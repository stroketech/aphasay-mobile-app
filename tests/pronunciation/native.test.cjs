const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');

const js = ts.transpileModule(
  fs.readFileSync(
    path.resolve(__dirname, '../../src/practice/pronunciation/native.ts'),
    'utf8',
  ),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;

function nativePlayer() {
  const actions = [];
  let emit;
  const expo = {
    setAudioModeAsync: async (options) => actions.push(options),
    createAudioPlayer: () => ({
      addListener(name, cb) {
        assert.equal(name, 'playbackStatusUpdate');
        emit = cb;
        return {
          remove() {
            actions.push('removed');
          },
        };
      },
      seekTo(...args) {
        actions.push(args);
      },
      pause() {
        actions.push('pause');
      },
      remove() {
        actions.push('release');
      },
    }),
  };
  const native = {};
  new Function('exports', 'require', js)(native, (name) => {
    assert.equal(name, 'expo-audio');
    return expo;
  });
  const player = native.openClip(3);
  const listen = () => player.listen((event) => actions.push(event));
  return { native, player, actions, listen, send: (status) => emit(status) };
}
const ended = { didJustFinish: true, isLoaded: true, duration: 0.8 };

test('replay ignores previous end and requires a new playback before confirming audio', async () => {
  const { player, actions, listen, send } = nativePlayer();
  const off = listen();
  send({ playing: true });
  send(ended);
  off();
  await player.rewind();
  listen();
  send(ended);
  send({ isBuffering: true });
  send({ playing: true });
  send({ playing: true });
  send(ended);
  assert.deepEqual(actions, [
    'playing',
    'ended',
    'removed',
    [0, 0, 0],
    'playing',
    'ended',
  ]);
});

test('invalid durations, muted audio and load failures cannot complete a cue', () => {
  for (const status of [
    { mute: true },
    { playbackState: 'failed' },
    { ...ended, isLoaded: false },
    { ...ended, duration: 0 },
    { ...ended, duration: Infinity },
    { ...ended, duration: NaN },
  ]) {
    const { listen, actions, send } = nativePlayer();
    listen();
    send({ playing: true });
    send(status);
    assert.deepEqual(actions, ['playing', 'error']);
  }
});

test('buffering is distinct from interruption and the session respects silent mode', async () => {
  const { native, player, listen, actions, send } = nativePlayer();
  await native.prepare();
  listen();
  send({ playing: true });
  send({ isBuffering: true });
  send({ playing: false, isBuffering: false });
  player.release();
  assert.deepEqual(actions, [
    {
      playsInSilentMode: false,
      allowsRecording: false,
      shouldPlayInBackground: false,
    },
    'playing',
    'interrupted',
    'pause',
    'release',
  ]);
});
