import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaults,
  empty,
  visible,
  toggle,
  remove,
  decode,
  ordered,
  player,
} from '../src/screens/aphasay/board.ts';

test('bundled phrases are available without a profile or storage', () => {
  for (const group of [
    'Needs',
    'Pain',
    'Emotions',
    'People',
    'Places',
    'Activities',
    'Emergency',
    'Greetings',
  ]) {
    assert.ok(visible(empty, group).length >= 3);
  }
  assert.equal(new Set(defaults.map((p) => p.id)).size, defaults.length);
  assert.deepEqual(decode(null), empty);
});
const custom = { id: 'u1', group: 'People', text: 'Please call my sister' };
test('local custom phrases, edits and favorites survive a reload by id', () => {
  const data = toggle(toggle({ custom: [custom], stars: [] }, custom.id), 'help');
  const updated = { ...custom, group: 'Needs', text: 'I need my glasses' };
  const restored = decode(JSON.stringify({ ...data, custom: [updated] }));
  assert.deepEqual(
    visible(restored, 'Favorites').map((c) => c.text),
    [updated.text, 'Help me please'],
  );
  assert.equal(visible(restored, 'Needs')[0].id, custom.id);
  assert.deepEqual(toggle(remove(restored, custom.id), 'help'), empty);
});
test('invalid storage fails closed without overwriting data', () => {
  for (const data of [
    '{',
    'null',
    JSON.stringify({ custom: [custom, custom], stars: [] }),
    JSON.stringify({ ...empty, stars: ['missing'] }),
    JSON.stringify({ custom: [{ ...custom, text: ' ' }], stars: [] }),
  ]) {
    assert.throws(() => decode(data));
  }
});
test('reopening waits for an outstanding save and failures do not poison the queue', async () => {
  let saved = null;
  const failed = ordered(async () => {
    throw Error('locked');
  });
  const write = ordered(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    saved = 'saved';
  });
  const read = ordered(async () => saved);
  await assert.rejects(failed);
  assert.equal(await read, 'saved');
  await write;
});
function harness() {
  const states = [],
    calls = [];
  const engine = {
    stop: async () => {},
    speak: (text, options) => calls.push({ text, ...options }),
  };
  return { states, calls, engine, voice: player(engine, (s) => states.push(s)) };
}
test('rapid changes and stale callbacks never play an outdated pending phrase', async () => {
  const { voice, calls, states } = harness();
  await Promise.all([voice.play('Yes'), voice.play('No')]);
  assert.deepEqual(
    calls.map((c) => c.text),
    ['No'],
  );
  await voice.play('Stop please');
  calls[0].onDone();
  calls[0].onError();
  assert.equal(states.at(-1), 'playing');
  calls[1].onStopped();
  assert.equal(states.at(-1), 'idle');
});
test('leaving before stop resolves cancels queued audio', async () => {
  const { voice, calls, states } = harness();
  const pending = voice.play('Hello');
  voice.stop();
  await pending;
  assert.equal(calls.length, 0);
  assert.equal(states.at(-1), 'idle');
});
test('speech error and failed stop allow retry', async () => {
  const { voice, calls, engine, states } = harness();
  engine.stop = async () => {
    throw Error('unavailable');
  };
  await voice.play('Hello');
  assert.equal(states.at(-1), 'failed');
  engine.stop = async () => {};
  await voice.play('Hello');
  calls[0].onError();
  assert.equal(states.at(-1), 'failed');
  await voice.play('Hello');
  calls[1].onDone();
  assert.equal(states.at(-1), 'idle');
});
