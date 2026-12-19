// node --test tests/conversation.test.mjs (Node 24)
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanPhrase, createPlayer, groups, limit } from '../src/screens/aphasay/conversation.ts';

test('each audience has unique, complete visual cards', () => {
  assert.deepEqual(groups.map(g => g.name), ['Healthcare team', 'Family', 'Someone new']);
  for (const group of groups) {
    assert.equal(group.sections.length, 3);
    for (const section of group.sections) {
      assert.ok(section.title);
      assert.equal(section.cards.length, 4);
    }
    const cards = group.sections.flatMap(section => section.cards);
    assert.equal(new Set(cards.map(p => p[1])).size, cards.length);
    for (const [icon, words] of cards) {
      assert.ok(icon && words);
      assert.equal(cleanPhrase(words), words);
    }
  }
});

function setup(overrides = {}) {
  const calls = [], states = [];
  const player = createPlayer({
    speak: (text, options) => calls.push({ text, options }),
    stop: async () => {},
    ...overrides,
  }, state => states.push(state));
  return { calls, states, ...player };
}

test('only a valid message plays, preserving the chosen words', async () => {
  const { play, calls } = setup();
  await play('   ');
  await play('x'.repeat(limit + 1));
  await play('  Please wait.  ');
  await play('duplicate');
  assert.deepEqual(calls.map(c => c.text), ['Please wait.']);
  calls[0].options.onDone();
  await play('x'.repeat(limit));
  assert.equal(calls.length, 2);
});

test('stop skips idle speech and stale completions cannot interrupt replay', async () => {
  let stops = 0;
  const { play, stop, calls, states } = setup({ stop: async () => { stops++; } });
  stop();
  await play('one');
  stop();
  await play('two');
  calls[0].options.onStopped();
  calls[0].options.onError(new Error());
  assert.equal(stops, 1);
  assert.equal(states.at(-1), 'speaking');
  calls[1].options.onStopped();
  assert.equal(states.at(-1), 'ready');
});

test('leaving while stop is pending cancels queued replay', async () => {
  const pending = Promise.withResolvers();
  let stops = 0;
  const { play, stop, calls } = setup({ stop: () => { stops++; return pending.promise; } });
  await play('one');
  stop();
  const replay = play('private');
  stop();
  pending.resolve();
  await replay;
  assert.equal(calls.length, 1);
  assert.equal(stops, 1);
});

test('both error paths release the player without exposing exception text', async () => {
  const { play, states, calls } = setup();
  await play('one');
  calls[0].options.onError(new Error('private'));
  await play('two');
  assert.deepEqual(states, ['speaking', 'error', 'speaking']);
  const broken = setup({ speak() { throw Error('private'); } });
  await broken.play('one');
  assert.deepEqual(broken.states, ['speaking', 'error']);
});

test('a rejected stop allows an explicit retry without replaying an old message', async () => {
  const { play, stop, calls, states } = setup({
    stop: async () => { throw new Error('unavailable'); },
  });
  await play('old message');
  stop();
  await play('new message');
  assert.deepEqual(calls.map(call => call.text), ['old message', 'new message']);
  calls[0].options.onDone();
  assert.equal(states.at(-1), 'speaking');
  calls[1].options.onDone();
  assert.equal(states.at(-1), 'ready');
});
