import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start, reduce, words, groups, levels, lengths, scope } from './round.ts';
import { playOnce } from './playback.ts';

const play = (s) => reduce(s, { type: 'play', slow: false });
const finish = (s, ok = true) => reduce(s, { type: 'end', request: s.request, ok });
const answer = (s, assisted = false) =>
  reduce(s, { type: 'answer', word: s.deck[s.index].target, assisted });

for (const count of [2, 3, 4])
  test(count + ' unique options with one match per word', () => {
    const s = start(count, 24);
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

test('every difficulty and length draws distinct targets and appropriate alternatives', () => {
  assert.equal(start().deck.length, 4);
  assert.equal(words.length, 24);
  assert.equal(new Set(words).size, 24);
  const category = (word) => Object.values(groups).findIndex((set) => set.includes(word));
  for (const length of lengths)
    for (const level of levels) {
      const s = start(level, length);
      assert.equal(s.deck.length, length);
      assert.equal(new Set(s.deck.map((i) => i.target)).size, length);
      for (const { choices, target } of s.deck) {
        assert.ok(choices.includes(target));
        assert.equal(choices.length, level === 'related' ? 4 : level);
        assert.equal(new Set(choices).size, choices.length);
        assert.equal(new Set(choices.map(category)).size, level === 'related' ? 1 : level);
      }
    }
});

test('static Metro manifest maps each pending en-US item to the right normal and slow files', () => {
  assert.equal(scope.review, 'pending');
  assert.equal(scope.locale, 'en-US');
  const manifest = readFileSync(new URL('./clips.ts', import.meta.url), 'utf8').replace(/\s/g, '');
  assert.equal(manifest.match(/require\(/g).length, 2 * words.length);
  for (const word of words) {
    assert.ok(
      manifest.includes(
        word + ":[require('./en-US/" + word + ".wav'),require('./en-US/" + word + "-slow.wav')]",
      ),
      word,
    );
  }
});

test('full session counts only completed replays, deduplicates reveals and locks final results', () => {
  let s = start('related', 24);
  for (let i = 0; i < 24; i++) {
    s = finish(play(s));
    s = finish(reduce(s, { type: 'play', slow: true }));
    s = finish(play(play(s)));
    if (i % 2) {
      s = reduce(reduce(s, { type: 'clue' }), { type: 'clue' });
    }
    s = reduce(answer(s), { type: 'next' });
  }
  assert.equal(s.replays, 48);
  assert.equal(s.clues, 12);
  assert.equal(s.results.filter((r) => r === 'supported').length, 12);
  assert.equal(s.results.filter((r) => r === 'independent').length, 12);
  assert.equal(play(s), s);
  assert.equal(reduce(s, { type: 'skip' }), s);
  assert.equal(start().replays, 0);
});

test('failure and interrupted replay never inflate replay or clue totals', () => {
  let s = finish(play(start()), false);
  s = finish(play(s));
  const pending = play(s);
  s = reduce(pending, { type: 'interrupt' });
  assert.equal(finish(s), s);
  assert.equal(s.clues, 0);
  assert.equal(s.replays, 0);
  assert.equal(answer(s), s);
});

test('brief buffering can complete but spurious ends and invalid duration fail closed', () => {
  const p = player();
  p.send({ playing: true });
  p.send({ playing: false, isBuffering: true });
  assert.deepEqual(p.events, []);
  p.send(end);
  assert.equal(p.events.at(-1), true);
  const empty = player();
  empty.send(end);
  assert.equal(empty.events.at(-1), false);
  const invalid = player();
  invalid.send({ playing: true });
  invalid.send({ ...end, duration: Infinity });
  assert.equal(invalid.events.at(-1), false);
});

test('a revoked player cannot break cleanup or suppress fallback', () => {
  const calls = [];
  const unavailable = () => {
    throw Error('revoked');
  };
  const cancel = playOnce(
    () => ({
      addListener: () => ({ remove: unavailable }),
      play: unavailable,
      pause: unavailable,
      remove: unavailable,
      release: () => calls.push('released'),
    }),
    (ok) => calls.push(ok),
  );
  cancel();
  assert.deepEqual(calls, ['released', false]);
});
