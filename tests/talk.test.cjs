// node --test tests/talk.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');

// Use the installed compiler and inject native boundaries without loading Expo in Node.
function load(file, modules) {
  const source = fs.readFileSync(path.join(__dirname, '../src/services', file + '.ts'), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const result = {};
  new Function('exports', 'require', js)(result, (key) => modules[key] ?? {});
  return result;
}

const root = 'file:///private/cache/';
const name = 'recording-01234567-89ab-cdef-0123-456789abcdef.m4a';
function native() {
  const events = [];
  const files = new Set();
  class Recorder {
    uri = root + 'Audio/' + name;
    async prepareToRecordAsync() {
      files.add(this.uri);
    }
    record() {
      events.push('record');
    }
    getStatus() {
      return { isRecording: true, durationMillis: 7000 };
    }
    async stop() {
      events.push('stop');
    }
    release() {
      events.push('release');
    }
  }
  class File {
    constructor(uri) {
      this.uri = uri;
    }
    get exists() {
      return files.has(this.uri);
    }
    delete() {
      files.delete(this.uri);
      events.push('delete');
    }
  }
  const api = load('device/talkClip', {
    'react-native': { Platform: { OS: 'android' } },
    'expo-file-system': { File, Paths: { cache: { uri: root } } },
    'expo-audio': {
      RecordingPresets: { HIGH_QUALITY: {} },
      AudioModule: { AudioRecorder: Recorder },
      setAudioModeAsync: async ({ allowsRecording }) => events.push(allowsRecording),
      createAudioPlayer: () => ({
        addListener() {},
        play() {
          events.push('play');
        },
        remove() {
          events.push('remove');
        },
      }),
    },
  });
  return { ...api, files, events, Recorder, File };
}

test('manual review converts milliseconds, releases player before erasure, tolerates repeated erase', async () => {
  const { TalkClip, events, files } = native();
  const take = new TalkClip();
  await take.start(() => false);
  await take.finish();
  assert.equal(take.seconds, 7);
  take.play(() => {});
  take.erase();
  take.erase();
  assert.equal(files.size, 0);
  assert.deepEqual(events, [true, 'record', 'stop', 'release', false, 'play', 'remove', 'delete']);
});

test('leaving during preparation never starts capture', async () => {
  const { TalkClip, events, files } = native();
  const take = new TalkClip();
  let calls = 0;
  await take.start(() => ++calls > 1);
  await take.finish();
  take.erase();
  assert.ok(!events.includes('record'));
  assert.equal(files.size, 0);
});

test('failed stop retains a deletion handle and restores audio mode', async () => {
  const { TalkClip, Recorder, events, files } = native();
  Recorder.prototype.stop = async () => {
    throw Error();
  };
  const take = new TalkClip();
  await take.start(() => false);
  await assert.rejects(take.finish());
  take.erase();
  assert.equal(files.size, 0);
  assert.deepEqual(events.slice(-3), ['release', false, 'delete']);
});

test('restrict legacy cleanup to Expo recording files and surface failed deletion', () => {
  const { deleteTalkClip, files, File } = native();
  for (const uri of [
    'https://example.org/a',
    root + '../Audio/' + name,
    root + 'Audio/private.txt',
  ]) {
    assert.throws(() => deleteTalkClip(uri));
  }
  const uri = root + 'ExpoAudio/' + name;
  files.add(uri);
  File.prototype.delete = () => {};
  assert.throws(() => deleteTalkClip(uri));
});

test('online review sends only this clip and transcript, never reconstructs after cancellation', async () => {
  const calls = [];
  const controller = new AbortController();
  const { processUtterance } = load('ai/aiPipeline', {
    '../../stores/useAuthStore': { captureOwner: () => () => true },
    './openaiTranscription': {
      transcribeAudio: async (...args) => {
        calls.push(args);
        return 'hello';
      },
    },
    './openaiReconstruction': {
      reconstructSpeech: async (...args) => {
        calls.push(args);
        return { confidence: 1 };
      },
    },
    '../../types/models': { ConfidenceTier: {} },
    '../../config/constants': { AIConstants: {} },
  });
  const { signal } = controller;
  await processUtterance('clip', signal);
  assert.deepEqual(calls, [
    ['clip', { purpose: 'talk', signal }],
    ['hello', signal],
  ]);
  const pending = processUtterance('next', signal);
  controller.abort();
  await assert.rejects(pending);
  assert.equal(calls.length, 3);
});

test('interruption is reported and a stopped player cannot finish the next replay', async () => {
  const { TalkClip, Recorder, events } = native();
  Recorder.prototype.getStatus = () => ({ isRecording: false, durationMillis: 1000 });
  const take = new TalkClip();
  let interrupted;
  const signal = new Promise((resolve) => {
    interrupted = resolve;
  });
  await take.start(
    () => false,
    () => assert.fail('unexpected timer'),
    interrupted,
  );
  await signal;
  await take.finish();
  take.play(() => assert.fail('stale callback'));
  take.stopPlayer();
  take.play(() => assert.fail('stale callback'));
  take.erase();
  assert.deepEqual(events.slice(-5), ['play', 'remove', 'play', 'remove', 'delete']);
});


for (const change of ['transcription', 'reconstruction']) {
  test('Talk discards a changed account during ' + change, async () => {
    let current = true;
    let reconstructed = 0;
    const { processUtterance } = load('ai/aiPipeline', {
      '../../stores/useAuthStore': { captureOwner: () => () => current },
      './openaiTranscription': { transcribeAudio: async () => {
        if (change === 'transcription') current = false;
        return 'synthetic';
      } },
      './openaiReconstruction': { reconstructSpeech: async () => {
        reconstructed++;
        current = false;
        return { confidence: 1 };
      } },
      '../../types/models': { ConfidenceTier: {} },
      '../../config/constants': { AIConstants: {} },
    });
    await assert.rejects(processUtterance('fixture', new AbortController().signal), /cancelled/);
    assert.equal(reconstructed, change === 'transcription' ? 0 : 1);
  });
}
