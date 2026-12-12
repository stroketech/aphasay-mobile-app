import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  defaults,
  empty,
  visible,
  decode,
  player,
  change,
  promote,
  draftId,
  search,
  columns,
  bytes,
  commitBoard,
} from '../src/screens/aphasay/board.ts';
import { clipPlayer } from '../src/screens/aphasay/boardPlayback.ts';

const personal = { id: 'u1', text: ' Where   is my bag? ', icon: '❤️', group: 'Needs' };
const board = change(empty, personal, true);
test('bundled files match all authored phrases and static Metro references', () => {
  const dir = new URL('../src/screens/aphasay/boardAudio/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', dir)));
  const map = readFileSync(new URL('clips.ts', dir), 'utf8');
  assert.deepEqual(
    Object.keys(manifest),
    defaults.map((p) => p.id),
  );
  for (const { id, text } of defaults) {
    assert.equal(manifest[id].text, text);
    assert(map.includes(id + ": require('./" + id + ".mp3')"));
    assert.equal(
      createHash('sha256')
        .update(readFileSync(new URL(id + '.mp3', dir)))
        .digest('hex'),
      manifest[id].sha256,
    );
  }
  assert.equal(manifest.call.spoken, 'Call nine one one');
});
test('combined add and favorite normalizes text and preserves a personal symbol', () => {
  assert.equal(board.custom[0].text, 'Where is my bag?');
  assert.equal(visible(decode(JSON.stringify(board)), 'Favorites')[0].icon, '❤️');
  assert.equal(draftId(board, 1), 'u2');
});
test('personal search includes multiple words, punctuation, case and category', () => {
  assert.equal(search(board, 'All', 'bag NEEDS')[0].id, 'u1');
  assert.equal(search(board, 'My cards', 'My    BAG?').length, 1);
  assert.deepEqual(search(board, 'Favorites', 'yes'), []);
  assert.deepEqual(
    search(board, 'Pain', 'arm hurts').map((c) => c.id),
    ['arm'],
  );
});
test('reject empty words, invalid icons, oversized and duplicate cards', () => {
  for (const text of ['   ', ' YES ', 'x'.repeat(121), ' where IS   my bag?'])
    assert.throws(() => change(board, { ...personal, id: 'u2', text }, false));
  assert.throws(() =>
    decode(JSON.stringify({ custom: [{ ...personal, icon: 'invalid' }], stars: [] })),
  );
});
test('editing across topics preserves favorites and allows removal', () => {
  const moved = change(board, { ...personal, group: 'People' }, true);
  assert.equal(visible(moved, 'Favorites')[0].group, 'People');
  assert.deepEqual(change(moved, personal, false).stars, []);
});
test('favorite order is durable and duplicates are normalized', () => {
  const ordered = promote({ ...board, stars: ['u1', 'yes', 'help'] }, 'help');
  assert.deepEqual(
    visible(decode(JSON.stringify(ordered)), 'Favorites').map((c) => c.id),
    ['help', 'u1', 'yes'],
  );
  assert.deepEqual(decode('{"custom":[],"stars":["yes","yes"]}').stars, ['yes']);
});
test('adaptive columns shrink with font scale, wider cards and small screens', () => {
  assert.deepEqual(
    [
      columns(320, 1, false),
      columns(390, 1, false),
      columns(390, 2, false),
      columns(390, 1, true),
      columns(1024, 1, false),
      columns(1024, 1, true),
    ],
    [1, 2, 1, 1, 4, 2],
  );
});
test('UTF-8 budget is checked before any write', async () => {
  assert.equal(bytes(board), Buffer.byteLength(JSON.stringify(board)));
  let writes = 0;
  await assert.rejects(
    commitBoard(
      async () => null,
      async () => {
        writes++;
      },
      empty,
      { custom: Array(50).fill(personal), stars: [] },
    ),
    /full/,
  );
  assert.equal(writes, 0);
});
test('queued stale screen cannot overwrite saved words', async () => {
  let stored = null;
  const save = (next) =>
    commitBoard(
      async () => stored,
      async (raw) => {
        stored = raw;
      },
      empty,
      next,
    );
  const results = await Promise.allSettled([save(board), save(empty)]);
  assert.equal(results[0].status, 'fulfilled');
  assert.equal(results[1].reason.message, 'stale');
  assert.equal(decode(stored).custom[0].id, 'u1');
});
test('locked read or interrupted save never reports a successful update', async () => {
  let writes = 0;
  const fail = async () => {
    throw Error('locked');
  };
  await assert.rejects(
    commitBoard(
      fail,
      async () => {
        writes++;
      },
      empty,
      board,
    ),
  );
  assert.equal(writes, 0);
  await assert.rejects(commitBoard(async () => null, fail, empty, board));
  await commitBoard(
    async () => null,
    async () => {
      writes++;
    },
    empty,
    board,
  );
  assert.equal(writes, 1);
});
function clips(limit = 10000) {
  const log = [],
    events = [],
    states = [];
  const voice = clipPlayer(
    (id) => ({
      addListener(_, f) {
        events.push(f);
        return {
          remove() {
            log.push('detach');
          },
        };
      },
      play() {
        log.push(id);
      },
      pause() {
        log.push('pause');
      },
      remove() {
        log.push('remove');
      },
      release() {
        log.push('release');
      },
      setPlaybackRate(n) {
        log.push(n);
      },
    }),
    (s) => states.push(s),
    limit,
  );
  return { voice, log, events, states };
}
test('interruptions release resources once and ignore late events', async () => {
  const { voice, events, states, log } = clips();
  voice.play(1, true);
  events[0]({ playing: true });
  events[0]({ playing: false });
  await new Promise((r) => setTimeout(r, 250));
  events[0]({ didJustFinish: true });
  voice.stop();
  assert.deepEqual(states, ['playing', 'interrupted']);
  assert.deepEqual(log, [0.75, 1, 'detach', 'pause', 'remove', 'release']);
});
test('replay drops previous completion and validates current duration', () => {
  const { voice, events, states } = clips();
  voice.play(1, false);
  voice.play(2, false);
  events[0]({ playbackState: 'error' });
  assert.equal(states.at(-1), 'playing');
  events[1]({ playing: true });
  events[1]({ playing: false });
  events[1]({ didJustFinish: true, isLoaded: true, duration: 1 });
  assert.equal(states.at(-1), 'finished');
});
test('stop, load errors, mute and invalid duration have distinct outcomes', () => {
  const { voice, events, states } = clips();
  voice.play(1, false);
  voice.stop();
  assert.equal(states.at(-1), 'idle');
  for (const status of [
    { playbackState: 'failed' },
    { mute: true },
    { didJustFinish: true, duration: 0 },
  ]) {
    voice.play(1, false);
    events.at(-1)(status);
    assert.equal(states.at(-1), 'failed');
  }
});
test('hung audio and absent TTS callbacks time out and cannot replay later', async () => {
  const { voice, states } = clips(10);
  voice.play(1, false);
  let speech, done;
  const tts = player(
    {
      stop: async () => {},
      speak: (_, o) => {
        done = o.onDone;
      },
    },
    (s) => (speech = s),
    10,
  );
  await tts.play('Example');
  await new Promise((r) => setTimeout(r, 35));
  done();
  assert.equal(states.at(-1), 'failed');
  assert.equal(speech, 'failed');
});
test('synchronous native initialization errors remain recoverable', async () => {
  let state;
  const fail = () => {
    throw Error('unavailable');
  };
  clipPlayer(fail, (s) => (state = s)).play(1, false);
  assert.equal(state, 'failed');
  await player({ stop: fail, speak: fail }, (s) => (state = s)).play('Test');
  assert.equal(state, 'failed');
});
