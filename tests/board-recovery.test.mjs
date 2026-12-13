import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  decode,
  empty,
  change,
  remove,
  commitBoard,
  recordingFor,
  defaults,
} from '../src/screens/aphasay/board.ts';
import {
  preferenceKey,
  parseOptions,
  defaults as options,
} from '../src/screens/aphasay/boardPreferences.ts';

const phrase = { id: 'u365', text: 'My glasses', group: 'People', icon: '❤️' };
const before = change({ ...empty, stars: ['yes', 'help'] }, phrase, true);
const after = remove(before, phrase.id);

test('saved choices are separate across account, guest and profile scopes', () => {
  const ids = ['a.1', 'a.2', 'guest.1', 'b.1'].map((key) => 'board.v1.' + key);
  assert.equal(new Set([...ids, ...ids.map(preferenceKey)]).size, 8);
});
test('preferences only round-trip explicit booleans, never device consent or personal text', () => {
  const value = { ...options, offlineOnly: true, large: true, contrast: true };
  assert.deepEqual(
    parseOptions(JSON.stringify({ ...value, query: 'private', consent: true, custom: [phrase] })),
    value,
  );
  assert.deepEqual(parseOptions(null), options);
  for (const raw of ['{}', 'null', '[', '[]', JSON.stringify({ ...options, offlineOnly: 'false' })])
    assert.throws(() => parseOptions(raw));
});
test('every bundled recording resolves, personal audio requires an exact match', () => {
  for (const card of defaults) assert.equal(recordingFor(card), card.id);
  assert.equal(recordingFor({ ...phrase, text: 'Hello' }), 'hello');
  for (const text of ['hello', 'Hello?', 'Hello there', 'No pain', 'I am not in pain', ' No'])
    assert.equal(recordingFor({ ...phrase, text }), undefined);
});
test('lost acknowledgement on deletion is safe to retry exactly once', async () => {
  let raw = JSON.stringify(before),
    writes = 0;
  const read = async () => raw;
  const save = async (value) => {
    raw = value;
    writes++;
    throw Error('lost acknowledgement');
  };
  await assert.rejects(commitBoard(read, save, before, after), /lost/);
  await commitBoard(read, save, before, after);
  assert.equal(writes, 1);
  assert.deepEqual(decode(raw), after);
});
test('undo restores personal words, icon and favorite order after a failed restore', async () => {
  let raw = JSON.stringify(after);
  await assert.rejects(
    commitBoard(
      async () => raw,
      async () => {
        throw Error('locked');
      },
      after,
      before,
    ),
  );
  assert.deepEqual(decode(raw), after);
  await commitBoard(
    async () => raw,
    async (value) => {
      raw = value;
    },
    after,
    before,
  );
  assert.deepEqual(decode(raw), before);
});
test('undo cannot revert a later write, even after a separate screen changed the board', async () => {
  const newer = change(after, { ...phrase, id: 'u100' }, false);
  let writes = 0;
  await assert.rejects(
    commitBoard(
      async () => JSON.stringify(newer),
      async () => {
        writes++;
      },
      after,
      before,
    ),
    /stale/,
  );
  assert.equal(writes, 0);
});
