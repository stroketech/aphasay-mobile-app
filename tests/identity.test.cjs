// node --test tests/identity.test.cjs. No device, network or real credentials.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (mod, path) => mod._compile(ts.transpileModule(
  fs.readFileSync(path, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } },
).outputText, path);
const mock = (name, exports) => {
  const id = require.resolve(name);
  require.cache[id] = { id, loaded: true, exports };
};
const disk = new Map();
mock('@react-native-async-storage/async-storage', {
  getItem: async key => disk.get(key) ?? null,
  setItem: async (key, value) => disk.set(key, value),
});
mock('react-native-url-polyfill/auto', {});
const project = 'abcdefghijklmnopqrst';
process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://' + project + '.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_fixture';
delete process.env.EXPO_PUBLIC_APHASAY_IDENTITY;
const config = require.resolve('../src/config/supabase');
assert.throws(() => require(config).createIdentityClient());
delete require.cache[config];
process.env.EXPO_PUBLIC_APHASAY_IDENTITY = 'true';
const { createAuthStore } = require('../src/stores/useAuthStore');
const a = '11111111-1111-4111-8111-111111111111';
const b = '22222222-2222-4222-8222-222222222222';
const user = id => ({ id, email: 'same@example.invalid', user_metadata: { role: 'caregiver' } });
const login = store => store.getState().signIn(' same@example.invalid ', 'fixture');
const tick = () => new Promise(resolve => setImmediate(resolve));

test('real SDK sends only identity requests and signs out locally', async () => {
  const calls = [];
  global.fetch = async (url, init) => {
    const path = String(url).replace(process.env.EXPO_PUBLIC_SUPABASE_URL, '');
    calls.push(path);
    if (path.includes('/token')) {
      assert.equal(JSON.parse(init.body).email, user(a).email);
      return Response.json({ access_token: 'token', refresh_token: 'refresh', expires_in: 3600, user: user(a) });
    }
    assert.equal(init.headers.Authorization, 'Bearer token');
    return Response.json(user(a));
  };
  const store = createAuthStore();
  await login(store);
  assert.deepEqual(store.getState().currentUser, { id: a, email: user(a).email });
  assert.ok(!JSON.stringify(store.getState()).includes('token'));
  store.getState().signOut();
  await tick();
  assert.deepEqual(calls, ['/auth/v1/token?grant_type=password', '/auth/v1/user', '/auth/v1/logout?scope=local']);
  assert.equal(disk.size, 0);
});

function fixture() {
  let id = a;
  const client = {
    signInWithPassword: async () => ({ data: {
      session: { user: user(id), access_token: 'test', expires_at: Date.now()/1000 + 600 },
      user: user(id),
    } }),
    getUser: async () => ({ data: { user: user(id) } }),
    signOut: async () => {},
  };
  return { client, store: createAuthStore(() => client), switchTo: value => { id = value; } };
}

test('guest, A and B have distinct stores even with the same email and late writes', async t => {
  const { store, switchTo } = fixture();
  t.after(() => store.getState().signOut());
  let owner;
  t.mock.method(require('react'), 'useContext', () => owner);
  const open = async () => {
    owner = { namespace: store.getState().namespace };
    const api = name => require('../src/stores/' + name)[name].useApi();
    const sessions = api('useSessionStore');
    const practice = api('useSelfiStore');
    const talk = api('useTalkStore');
    const profile = api('useProfileStore');
    await tick();
    return { sessions, practice, talk, profile };
  };
  const guest = await open();
  guest.sessions.getState().addSession({ id: 'guest' });
  await login(store);
  const first = await open();
  assert.deepEqual(first.sessions.getState().sessions, []);
  first.practice.getState().incrementSessionCount();
  first.talk.getState().setTranscription('private');
  first.profile.getState().setProfile({ name: 'A' });
  store.getState().signOut();
  switchTo(b);
  await login(store);
  const second = await open();
  first.sessions.getState().addSession({ id: 'A', audioUrl: 'file:///private' });
  assert.deepEqual(second.sessions.getState().sessions, []);
  assert.equal(second.practice.getState().sessionCount, 0);
  assert.equal(second.talk.getState().originalTranscription, '');
  assert.equal(second.profile.getState().profile, null);
  second.sessions.getState().addSession({ id: 'B' });
  store.getState().signOut();
  assert.deepEqual((await open()).sessions.getState().sessions, [{ id: 'guest' }]);
  switchTo(a);
  await login(store);
  const restored = await open();
  assert.equal(restored.practice.getState().sessionCount, 1);
  assert.deepEqual(restored.sessions.getState().sessions, [{ id: 'A', audioUrl: 'file:///private' }]);
  assert.equal(restored.talk.getState().originalTranscription, '');
});

test('cancel wins over late password response and repeated submit', async () => {
  const { store, client } = fixture();
  let count = 0;
  const start = client.signInWithPassword;
  client.signInWithPassword = () => { count++; return start(); };
  const pending = login(store);
  void login(store);
  store.getState().cancel();
  await pending;
  assert.equal(count, 1);
  assert.equal(store.getState().currentUser, null);
  assert.equal(store.getState().error, null);
});

test('mismatched and anonymous users cannot open local history', async () => {
  const { store, client } = fixture();
  for (const value of [user(b), { ...user(a), is_anonymous: true }]) {
    client.getUser = async () => ({ data: { user: value } });
    await login(store);
    assert.equal(store.getState().namespace, '');
  }
});

test('expiry returns to guest', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { store } = fixture();
  await login(store);
  assert.ok(store.getState().currentUser);
  t.mock.timers.tick(601000);
  assert.equal(store.getState().currentUser, null);
});

test('offline, recovery and rejected verification', async () => {
  const { store, client } = fixture();
  const verify = client.getUser;
  client.getUser = async () => { throw Error('private details'); };
  await login(store);
  assert.doesNotMatch(store.getState().error, /private details/);
  client.getUser = verify;
  await login(store);
  assert.ok(store.getState().currentUser);
  client.getUser = async () => ({ data: { user: null }, error: Error('revoked') });
  await store.getState().verify();
  assert.equal(store.getState().namespace, '');
});

test('late verification failure cannot sign out a different account', async () => {
  const { store, client, switchTo } = fixture();
  await login(store);
  const original = client.getUser;
  const pending = Promise.withResolvers();
  client.getUser = () => pending.promise;
  const check = store.getState().verify();
  store.getState().signOut();
  client.getUser = original;
  switchTo(b);
  await login(store);
  pending.reject(Error('offline'));
  await check;
  assert.equal(store.getState().currentUser.id, b);
  store.getState().signOut();
});

test('stale voice response cannot play or fall back under another identity', async () => {
  const { useAuthStore, captureOwner } = require('../src/stores/useAuthStore');
  const pending = Promise.withResolvers();
  const calls = [];
  mock('expo-speech', { speak: () => calls.push('device') });
  mock('../src/services/device/audioPlayback', { playFromArrayBuffer: () => calls.push('play') });
  mock('../src/services/ai/elevenLabs', { synthesizeWithClonedVoice: () => pending.promise });
  mock('../src/services/ai/openaiTTS', { synthesizeSpeech: () => calls.push('fallback') });
  mock('../src/services/ai/openaiTranscription', {});
  mock('../src/services/ai/openaiReconstruction', {});
  const { speakText } = require('../src/services/ai/aiPipeline');
  const current = captureOwner();
  const speaking = speakText('private', 'voice');
  useAuthStore.setState({ namespace: 'account' });
  useAuthStore.setState({ namespace: '' });
  pending.resolve(new ArrayBuffer(8));
  await speaking;
  assert.equal(current(), false);
  assert.deepEqual(calls, []);
});

test('rejects a response delayed beyond the whole sign-in window', async t => {
  const { client, store } = fixture();
  const start = Date.now();
  const clock = t.mock.method(Date, 'now', () => start);
  client.getUser = async () => {
    clock.mock.mockImplementation(() => start + 31000);
    return { data: { user: user(a) } };
  };
  await login(store);
  assert.equal(store.getState().currentUser, null);
});

test('account keys never fall back to guest or another account', async () => {
  const keys = new Map();
  mock('expo-secure-store', {
    getItemAsync: async key => keys.get(key) ?? null,
    setItemAsync: async (key, value) => keys.set(key, value),
    deleteItemAsync: async key => keys.delete(key),
  });
  const { useAuthStore } = require('../src/stores/useAuthStore');
  const { getOpenAIKey, setOpenAIKey, clearKeys } = require('../src/services/networking/apiKeyManager');
  await setOpenAIKey('guest');
  useAuthStore.setState({ namespace: a });
  assert.equal(await getOpenAIKey(), null);
  await setOpenAIKey('first');
  const delayed = getOpenAIKey();
  useAuthStore.setState({ namespace: b });
  assert.equal(await delayed, null);
  assert.equal(await getOpenAIKey(), null);
  await clearKeys();
  useAuthStore.setState({ namespace: a });
  assert.equal(await getOpenAIKey(), 'first');
  useAuthStore.setState({ namespace: '' });
  assert.equal(await getOpenAIKey(), 'guest');
});
