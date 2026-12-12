import test from 'node:test';
import assert from 'node:assert/strict';
import { available, home, history, record } from '../src/practice/model.ts';

const now = new Date(2026, 11, 12, 10).getTime();
const scope = { curriculum: 'daily', version: 'v1', locale: 'en-US' };
const menu = { ...scope, id: 'a', label: 'Read a menu', goalId: 'menu', modality: 'read',
  concept: 'menu', requires: [], bundled: true, review: 'approved' };
const pack = { ...scope, items: [menu, { ...menu, id: 'b' },
  { ...menu, id: 'c', goalId: 'message', modality: 'listen', label: 'Listen to a message' },
  { ...menu, id: 'd', review: 'pending' }, { ...menu, id: 'e', bundled: false }] };
const row = record(menu, 's1', now, { result: 'independent', clues: 0, replays: 0 });
const view = (...rows) => home(pack, rows, now);

test('review and offline gates apply before goal deduplication', () => {
  assert.deepEqual(available(pack).map(i => i.id), ['a','b','c']);
  assert.deepEqual(view().goals.map(i => i.id), ['a','c']);
  assert.equal(view().suggestion, null);
});
test('supported retry uses #3 alternate even after a skip', () => {
  const state = view({ ...row, at: now-1, clues: 1 }, { ...row, sessionId: 's2', result: 'skip' });
  assert.equal(state.suggestion.item.id, 'b');
  assert.equal(state.total('supported'), 1);
  assert.equal(state.total('skip'), 1);
  assert.equal(state.total('independent'), 0);
});
test('a replay is support, never an error', () => {
  assert.equal(view({ ...row, replays: 2 }).total('supported'), 1);
});
test('neutral events do not seed review', () => {
  for (const result of ['skip','unscored']) {
    const state = view({ ...row, result, clues: 1 });
    assert.equal(state.total(result), 1);
    assert.equal(state.suggestion, null);
  }
});
test('old, foreign or corrupt records do not enter weekly counts', () => {
  for (const patch of [{ locale:'es' }, { version:'v2' }, { curriculum:'other' },
    { modality:'listen' }, { itemId:'d' }, { at:now+1 }, { clues:-1 }, { result:'unknown' }]) {
    assert.equal(view({ ...row, ...patch }).rows.length, 0);
  }
  const old = view({ ...row, at:new Date(2026,11,5,23,59).getTime() });
  assert.equal(old.rows.length, 1);
  assert.equal(old.recent.length, 0);
  assert.equal(view({ ...row, at:new Date(2026,11,6).getTime() }).recent.length, 1);
});
test('deduplicate by launch, strip extra fields, bound storage and reject unreadable data', () => {
  assert.deepEqual(view({ ...row, name:'fake', recording:'fake' }, row).rows, [row]);
  assert.equal(history(pack, Array.from({length:105}, (_,i) => ({...row, sessionId:String(i)})), now).length,100);
  assert.throws(() => history(pack, null, now));
});

import { localLog } from '../src/practice/localLog.ts';

test('immediate reopen sees writes in order, then reset removes only the current key', async () => {
  const storage = new Map([['other','untouched']]);
  const log = localLog({
    getItem: async k => storage.get(k) ?? null,
    setItem: async (k,v) => storage.set(k,v),
    removeItem: async k => storage.delete(k),
  });
  const normalize = data => history(pack, data, now);
  await Promise.all([log.read('p', normalize, row), log.read('p', normalize, {...row,sessionId:'s2'}),
    log.read('p',normalize).then(rows => assert.equal(rows.length,2)), log.clear('p')]);
  assert.deepEqual(await log.read('p',normalize), []);
  assert.equal(storage.get('other'),'untouched');
  storage.set('p','broken');
  await assert.rejects(log.read('p',normalize,row));
  assert.equal(storage.get('p'),'broken');
  await log.clear('p');
  assert.equal(storage.has('p'),false);
});
