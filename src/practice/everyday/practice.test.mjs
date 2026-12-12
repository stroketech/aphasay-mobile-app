import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { advance, start } from './practice.ts';

const read = path => readFileSync(new URL(path, import.meta.url));
const catalog = JSON.parse(read('packs.json'));
const assets = read('clips.ts').toString();
const ids = new Set();

test('review-only English catalog and all six topics', () => {
  assert.equal(catalog.locale, 'en-US');
  assert.equal(catalog.review.clinical_review_status, 'pending');
  assert.deepEqual(catalog.packs.map(p => p.id), ['food','doctor','shop','travel','needs','family']);
  assert.match(read('EverydayPreview.tsx').toString(), /if \(!__DEV__\) return null/);
});

for (const pack of catalog.packs) {
  test(pack.title, () => {
    assert.ok(pack.visual_asset_id);
    assert.equal(pack.items.length, 3);
    const positions = new Set();
    for (const item of pack.items) {
      const { exercise_id, response, audio_asset_id, model_cue } = item;
      assert.ok(exercise_id.startsWith('everyday.' + pack.id + '.'));
      assert.ok(!ids.has(exercise_id));
      ids.add(exercise_id);
      assert.ok(item.stimulus && item.prompt && item.goal && item.semantic_cue);
      assert.equal(response.type, 'single_choice');
      assert.equal(new Set(response.choices).size, 2);
      assert.deepEqual(response.accepted_answers, [model_cue]);
      assert.ok(response.choices.includes(model_cue));
      positions.add(response.choices.indexOf(model_cue));
      assert.equal(audio_asset_id, catalog.locale + '.' + exercise_id + '.v1');
      const path = 'audio/' + audio_asset_id + '.mp3';
      assert.ok(assets.includes("'" + audio_asset_id + "': require('./" + path + "')"));
      const clip = read(path);
      assert.equal(clip.toString('ascii',0,3), 'ID3');
      assert.equal(createHash('sha256').update(clip).digest('hex'), item.audio_sha256);
      assert.equal(createHash('sha256').update(item.stimulus + ' ' + item.prompt).digest('hex'), item.transcript_sha256);
    }
    assert.equal(positions.size, 2);
  });
}

test('retry and two levels of help survive until explicit advance', () => {
  const hint = advance(start, 'hint');
  assert.equal(hint.cue, 1);
  const model = advance(advance(hint, 'retry'), 'hint');
  assert.equal(model.cue, 2);
  assert.equal(advance(model, 'hint').cue, 2);
  assert.equal(advance(model, 'next'), model);
  const done = advance(model, 'match');
  assert.equal(done.retried, true);
  assert.equal(done.cue, 2);
  assert.equal(advance(done, 'skip'), done);
  assert.deepEqual(advance(done, 'next'), { index: 1, cue: 0 });
});

test('skip clears clues and retries without credit', () => {
  assert.deepEqual(advance(advance(advance(start, 'retry'), 'hint'), 'skip'), { index: 1, cue: 0 });
  assert.deepEqual(advance(start, 'match'), { ...start, answer: 'matched' });
});

import { readingDraft } from './reading.ts';

test('reading adapter preserves meaning and cannot authorize publishing', () => {
  const items = catalog.packs.flatMap(p => p.items);
  const draft = readingDraft(items, catalog.locale, catalog.source_version);
  assert.equal(draft.publishable, false);
  assert.equal(draft.review, 'pending');
  draft.items.forEach(({ response, id, prompt }, i) => {
    assert.equal(id, items[i].exercise_id);
    assert.ok(prompt.includes(items[i].stimulus));
    assert.equal(response.kind, 'read');
    assert.equal(response.options.find(o => o.id === response.target).label, items[i].model_cue);
  });
  assert.throws(() => readingDraft(items, 'fr', '1'));
  assert.throws(() => readingDraft([items[0], items[0]], 'en-US', '1'));
  const invalid = { ...items[0], response: { ...items[0].response, accepted_answers: [] } };
  assert.throws(() => readingDraft([invalid], 'en-US', '1'));
});
