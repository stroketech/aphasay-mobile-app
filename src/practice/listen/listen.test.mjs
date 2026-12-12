import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start, reduce, words } from './round.ts';
import { playOnce } from './playback.ts';

const play = (s) => reduce(s, { type: 'play', slow: false });
const finish = (s, ok = true) => reduce(s, { type: 'end', request: s.request, ok });
const answer = (s, assisted = false) =>
  reduce(s, { type: 'answer', word: s.deck[s.index].target, assisted });

for (const count of [2, 3, 4])
  test(count + ' unique options with one match per word', () => {
    const s = start(count);
    assert.equal(new Set(s.deck.map((i) => i.target)).size, words.length);
    for (const i of s.deck) {
      assert.equal(i.choices.length, count);
      assert.equal(new Set(i.choices).size, count);
      assert.ok(i.choices.includes(i.target));
    }
  });

test('offline samples have WAV headers, signal and longer slow versions', () => {
  for (const w of words) {
    const [normal, slow] = ['', '-slow'].map((suffix) => {
      const data = readFileSync(new URL('./en-US/' + w + suffix + '.wav', import.meta.url));
      assert.equal(data.toString('ascii', 8, 12), 'WAVE');
      assert.ok(data.subarray(500).some((byte) => byte !== 0));
      return data.length;
    });
    assert.ok(slow > normal);
  }
});

test('silent initial state, slow replay, stale callback and double submit', () => {
  const s = start();
  assert.equal(answer(s), s);
  const replay = reduce(finish(play(s)), { type: 'play', slow: true });
  assert.equal(answer(replay), replay);
  assert.equal(reduce(replay, { type: 'end', request: 1, ok: true }), replay);
  assert.deepEqual(replay.results, []);
  const done = answer(finish(replay));
  assert.deepEqual(done.results, ['independent']);
  assert.equal(answer(done), done);
  assert.equal(play(done), done);
});
test('interruption or failed clip blocks answers and independent credit after retry', () => {
  const s = play(start());
  for (const failed of [reduce(s, { type: 'interrupt' }), finish(s, false)]) {
    assert.equal(finish(failed), failed);
    assert.equal(answer(failed), failed);
    assert.deepEqual(answer(finish(play(failed))).results, ['supported']);
  }
});
test('text fallback and reader support, skip and next round isolation', () => {
  const clue = reduce(play(start()), { type: 'clue' });
  assert.deepEqual(answer(clue).results, ['supported']);
  assert.deepEqual(answer(finish(play(start())), true).results, ['supported']);
  const next = reduce(reduce(clue, { type: 'skip' }), { type: 'next' });
  assert.deepEqual(answer(finish(play(next))).results, ['skipped', 'independent']);
});
test('a mismatch is recorded once and never auto advances', () => {
  const s = finish(play(start()));
  const item = s.deck[0];
  const missed = reduce(s, {
    type: 'answer',
    word: item.choices.find((w) => w !== item.target),
    assisted: false,
  });
  assert.deepEqual(missed.results, ['miss']);
  assert.equal(missed.index, 0);
  assert.equal(answer(missed), missed);
});

function player() {
  const events = [];
  let send;
  const cancel = playOnce(
    () => ({
      addListener(_, cb) {
        send = cb;
        return {
          remove() {
            events.push('unsub');
          },
        };
      },
      play() {},
      pause() {
        events.push('pause');
      },
      remove() {
        events.push('remove');
      },
      release() {
        events.push('release');
      },
    }),
    (ok) => events.push(ok),
  );
  return { cancel, send, events };
}
const end = { didJustFinish: true, isLoaded: true, duration: 1 };
test('exit or replacement stops and releases once, ignoring late success', () => {
  const p = player();
  p.cancel();
  p.cancel();
  p.send(end);
  assert.deepEqual(p.events, ['unsub', 'pause', 'remove', 'release']);
});
test('pause, mute, empty and completed playback are distinct', () => {
  for (const [status, ok] of [
    [{ playing: false }, false],
    [{ ...end, mute: true }, false],
    [{ ...end, duration: 0 }, false],
    [end, true],
  ]) {
    const p = player();
    p.send({ playing: true });
    p.send(status);
    p.send(end);
    assert.deepEqual(p.events, ['unsub', 'pause', 'remove', 'release', ok]);
  }
});
test('missing asset and stalled player fail without a learner deadline', (t) => {
  const results = [];
  playOnce(
    () => {
      throw Error();
    },
    (ok) => results.push(ok),
  );
  assert.deepEqual(results, [false]);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const p = player();
  t.mock.timers.tick(8001);
  assert.equal(p.events.at(-1), false);
});

test('revealing after audio failure clears the error and never earns independent credit', () => {
  const fallback = reduce(finish(play(start()), false), { type: 'clue' });
  assert.equal(fallback.clue, true);
  assert.equal(fallback.audio, 'idle');
  assert.deepEqual(answer(fallback).results, ['supported']);
});

test('reader enabled then disabled during the task still counts as support', () => {
  const s = reduce(finish(play(start())), { type: 'reader' });
  assert.deepEqual(answer(s).results, ['supported']);
});
