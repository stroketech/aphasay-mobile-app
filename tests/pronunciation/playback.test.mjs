import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayback, resolveAudio, tileWord } from '../../src/practice/pronunciation/playback.ts';

const sun = { id: 'sky.sun', revision: '1', text: 'Sun', locale: 'en-US' };
const moon = { ...sun, id: 'sky.moon', text: 'Moon' };
const clips = [sun, moon].map((w, i) => ({ ...w, asset: i+1, review: 'approved' }));
const voice = { locale: 'en-us', approved: true, offline: true };

test('prefer reviewed recording, isolate preview and require exact identity', () => {
  assert.equal(resolveAudio(sun, clips, [voice]), clips[0]);
  const draft = { ...clips[0], review: 'pending' };
  assert.equal(resolveAudio(sun, [draft], []), undefined);
  assert.equal(resolveAudio(sun, [draft], [], true), draft);
  for (const patch of [{ text: 'Son' }, { id: 'other' }, { revision: '2' }, { locale: 'en-GB' },
    { asset: 0 }, { asset: 'https://example.invalid' }]) {
    assert.equal(resolveAudio(sun, [{ ...clips[0], ...patch }], []), undefined);
  }
});

test('no network voices, language guessing, unapproved speech or empty input', () => {
  assert.equal(resolveAudio(sun, [], [voice]), voice);
  for (const patch of [{ locale: 'en' }, { locale: 'es-MX' }, { offline: false }, { approved: false }]) {
    assert.equal(resolveAudio(sun, [], [{ ...voice, ...patch }]), undefined);
  }
  assert.equal(resolveAudio({ ...sun, text: ' ' }, [], [voice]), undefined);
});

function fixture(prepare = async () => {}, voices = [], timeout) {
  const players = [], events = [];
  const playback = createPlayback(prepare, asset => {
    const p = {
      asset, plays: 0, rewinds: 0, releases: 0, removed: 0,
      play() { this.plays++; this.emit('playing'); },
      listen(cb) { this.emit = cb; return () => this.removed++; },
      async rewind() { this.rewinds++; },
      release() { this.releases++; },
    };
    players.push(p);
    return p;
  }, (...event) => events.push(event), { clips, voices }, timeout);
  return { ...playback, players, events };
}

test('latest tap wins even if preparation finishes out of order', async () => {
  const pending = [];
  const f = fixture(() => new Promise(resolve => pending.push(resolve)));
  const a = f.play(sun), b = f.play(moon);
  pending[1](); await b;
  pending[0](); await a;
  assert.deepEqual(f.players.map(p => p.asset), [2]);
  f.dispose();
});

test('rapid alternation silences old player and ignores late finish', async () => {
  const f = fixture();
  await f.play(sun); await f.play(moon);
  const p = f.players[0];
  assert.equal(p.releases, 1);
  assert.equal(p.removed, 1);
  p.emit('ended');
  assert.deepEqual(f.events.at(-1), [moon.id, 'playing']);
  f.dispose();
});

test('one completed clip cached until replacement or exit', async () => {
  const f = fixture();
  await f.play(sun);
  const p = f.players[0];
  const stale = p.emit;
  stale('ended');
  await f.play(sun);
  stale('error');
  assert.equal(p.rewinds, 1);
  assert.equal(p.plays, 2);
  assert.equal(p.releases, 0);
  p.emit('ended');
  await f.play(moon);
  assert.equal(p.releases, 1);
  f.dispose();
  assert.equal(f.players[1].releases, 1);
});

test('exit during rewind never reopens or reports after cleanup', async () => {
  const f = fixture();
  await f.play(sun);
  const p = f.players[0];
  p.emit('ended');
  let resume;
  p.rewind = () => new Promise(resolve => { resume = resolve; });
  const replay = f.play(sun);
  await Promise.resolve();
  f.dispose(); resume(); await replay;
  assert.equal(p.plays, 1);
  assert.equal(p.releases, 1);
});

test('interruption, background and manual stop allow explicit replay only', async () => {
  const f = fixture();
  await f.play(sun);
  f.players[0].emit('interrupted');
  assert.deepEqual(f.events.at(-1), [sun.id, 'interrupted']);
  await f.play(sun);
  f.stop(); f.stop();
  assert.equal(f.players[1].releases, 1);
  assert.deepEqual(f.events.at(-1), [sun.id, 'interrupted']);
  await f.play(moon);
  assert.deepEqual(f.events.at(-1), [moon.id, 'playing']);
  f.dispose();
});

test('missing locale cancels sound and fails closed', async () => {
  const f = fixture();
  await f.play(sun);
  await f.play({ ...sun, locale: 'es-MX', text: 'Sol' });
  assert.equal(f.players[0].releases, 1);
  assert.deepEqual(f.events.at(-1), [sun.id, 'unavailable']);
});

test('device preparation rejection, player error and stalled callback recover', async () => {
  let reject = true;
  const f = fixture(async () => { if (reject) throw Error(); }, [], 10);
  await f.play(sun);
  assert.equal(f.events.at(-1)[1], 'unavailable');
  reject = false;
  await f.play(sun);
  f.players[0].emit('error');
  assert.equal(f.players[0].releases, 1);
  await f.play(moon);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(f.players[1].releases, 1);
  assert.equal(f.events.at(-1)[1], 'unavailable');
});

test('approved offline adapter receives only authored word and is stopped on exit', async () => {
  let stopped = 0, finish;
  const f = fixture(undefined, [{ ...voice, start(text, cb) {
    assert.equal(text, 'Star'); finish = cb; return () => stopped++;
  } }]);
  await f.play({ ...sun, text: 'Star', id: 'sky.star' });
  f.dispose(); finish(true);
  assert.equal(stopped, 1);
  assert.equal(f.events.length, 2);
});

test('matching tiles with recycled local IDs cannot share another activity’s clip', () => {
  const tile = { id: 'l0', label: 'Hot' };
  const a = tileWord('match-0cd98673c05e2bbe', tile, 'en-US', '1');
  const b = tileWord('another-pair', tile, 'en-US', '1');
  const catalog = [{ ...a, asset: 42, review: 'approved' }];
  assert.equal(resolveAudio(a, catalog, []), catalog[0]);
  assert.equal(resolveAudio(b, catalog, []), undefined);
  assert.equal(resolveAudio(tileWord('', tile, 'en-US', '1'), catalog, [voice]), undefined);
});

test('synchronous listener failure cannot start a released player or leak a subscription', async () => {
  const actions = [];
  const audio = createPlayback(async () => {}, () => ({
    listen(callback) {
      callback('error');
      return () => actions.push('unsubscribe');
    },
    release() { actions.push('release'); },
    play() { actions.push('play'); },
  }), (_, state) => actions.push(state), { clips });
  await audio.play(sun);
  audio.dispose();
  assert.deepEqual(actions, ['loading', 'release', 'unavailable', 'unsubscribe']);
});
