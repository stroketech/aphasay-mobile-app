import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { practice, skipped } from './practice.ts';
import * as runtime from '../runtime.ts';
import { playback } from './playback.ts';

const read = (path) => readFileSync(new URL(path, import.meta.url));
const catalog = JSON.parse(read('packs.json'));
const assets = read('clips.ts').toString();
const ids = new Set();

test('review-only English catalog and all six topics', () => {
  assert.equal(catalog.locale, 'en-US');
  assert.equal(catalog.review.clinical_review_status, 'pending');
  assert.deepEqual(
    catalog.packs.map((p) => p.id),
    ['food', 'doctor', 'shop', 'travel', 'needs', 'family'],
  );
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
      assert.equal(clip.toString('ascii', 0, 3), 'ID3');
      assert.equal(createHash('sha256').update(clip).digest('hex'), item.audio_sha256);
      assert.equal(
        createHash('sha256')
          .update(item.stimulus + ' ' + item.prompt)
          .digest('hex'),
        item.transcript_sha256,
      );
    }
    assert.equal(positions.size, 2);
  });
}

import { readingDraft } from './reading.ts';

test('reading adapter preserves meaning and cannot authorize publishing', () => {
  const items = catalog.packs.flatMap((p) => p.items);
  const draft = readingDraft(items, catalog.locale, catalog.source_version);
  assert.equal(draft.publishable, false);
  assert.equal(draft.review, 'pending');
  draft.items.forEach(({ response, id, prompt }, i) => {
    assert.equal(id, items[i].exercise_id);
    assert.ok(prompt.includes(items[i].stimulus));
    assert.equal(response.kind, 'read');
    assert.equal(response.options.find((o) => o.id === response.target).label, items[i].model_cue);
  });
  assert.throws(() => readingDraft(items, 'fr', '1'));
  assert.throws(() => readingDraft([items[0], items[0]], 'en-US', '1'));
  const invalid = { ...items[0], response: { ...items[0].response, accepted_answers: [] } };
  assert.throws(() => readingDraft([invalid], 'en-US', '1'));
});

test('every model has a bundled recording matching its transcript fingerprint', () => {
  assert.equal(catalog.review.rights_status, 'pending');
  for (const item of catalog.packs.flatMap((p) => p.items)) {
    const hash = createHash('sha256').update(item.model_cue).digest('hex').slice(0, 12);
    const key = 'en-US.example.' + hash + '.v1';
    assert.equal(item.model_audio_asset_id, key);
    const path = 'audio/' + key + '.mp3';
    assert.ok(assets.includes("'" + key + "': require('./" + path + "')"));
    assert.equal(createHash('sha256').update(read(path)).digest('hex'), item.model_audio_sha256);
  }
});

const engine = practice(runtime);
const items = catalog.packs.flatMap((p) => p.items);
const deck = readingDraft(items, catalog.locale, catalog.source_version);
for (const mode of ['unassisted', 'retry', 'hint', 'example', 'listen', 'skip']) {
  test('shared reading session across all activities • ' + mode, () => {
    let state = engine.start();
    for (const item of deck.items) {
      const act = (type, id) => (state = engine.advance(deck, state, item.id, { type, id }));
      assert.equal(state.session.round.hintShown, false);
      assert.equal(state.retried, false);
      assert.equal(state.listened, false);
      const initial = state;
      act('next');
      act('tap', 'invalid');
      assert.equal(state, initial);
      if (mode === 'retry') {
        act('tap', item.response.options.find((o) => o.id !== item.response.target).id);
        assert.equal(state.retried, true);
      }
      if (['hint', 'example', 'skip'].includes(mode)) act('hint');
      if (mode === 'example') {
        act('hint');
        assert.ok(state.session.round.reveal);
        const revealed = state;
        assert.equal(act('hint'), revealed);
      }
      if (mode === 'listen') {
        act('listen');
        act('listen');
        assert.ok(state.listened);
        assert.equal(state.session.round.done.length, 0);
      }
      if (mode === 'skip') act('skip');
      else {
        act('tap', item.response.target);
        const matched = state;
        assert.equal(act('skip'), matched);
        assert.equal(act('hint'), matched);
        act('next');
      }
      const result = state.session.attempts.at(-1);
      assert.equal(result.itemId, item.id);
      assert.equal(
        result.result,
        mode === 'skip' ? 'skipped' : mode === 'unassisted' ? 'independent' : 'supported',
      );
      const moved = state;
      assert.equal(act('skip'), moved);
      assert.equal(act('tap', item.response.target), moved);
    }
    assert.equal(state.session.attempts.length, 18);
    assert.equal(skipped(items, state.session).length, mode === 'skip' ? 18 : 0);
  });
}

test('repeat only skipped tasks, in original order, with a fresh round', () => {
  let s = engine.start();
  for (const [i, task] of deck.items.slice(0, 3).entries()) {
    if (i === 1) s = engine.advance(deck, s, task.id, { type: 'tap', id: task.response.target });
    s = engine.advance(deck, s, task.id, { type: i === 1 ? 'next' : 'skip' });
  }
  assert.deepEqual(skipped(items, s.session), [items[0], items[2]]);
  assert.deepEqual(engine.start().session.attempts, []);
});

function fixture() {
  const logs = [],
    players = [];
  const audio = playback(
    (id) => {
      const player = {
        pauses: 0,
        removes: 0,
        rate: 1,
        play() {
          if (id === 0) throw Error();
        },
        pause() {
          this.pauses++;
          if (id === 2) throw Error();
        },
        remove() {
          this.removes++;
        },
        addListener(_, fn) {
          this.emit = fn;
          return { remove() {} };
        },
        setPlaybackRate(rate) {
          this.rate = rate;
        },
      };
      players.push(player);
      return player;
    },
    (state) => logs.push(state),
  );
  return { logs, players, audio };
}

test('replacement stops prompt and rejects late completion during slow model', () => {
  const { logs, players, audio } = fixture();
  audio.play(2, 'prompt', false);
  audio.play(1, 'example', true);
  assert.equal(players[0].removes, 1);
  assert.equal(players[1].rate, 0.8);
  players[0].emit({ didJustFinish: true });
  assert.equal(logs.at(-1), 'example');
  players[1].emit({ didJustFinish: true });
  audio.stop();
  assert.equal(players[1].removes, 1);
  assert.equal(logs.at(-1), 'idle');
});

test('missing assets, play throws, interruption and native error are recoverable', () => {
  const { logs, players, audio } = fixture();
  audio.play(undefined, 'prompt', false);
  assert.equal(logs.at(-1), 'failed');
  audio.play(0, 'prompt', false);
  assert.equal(logs.at(-1), 'failed');
  audio.play(1, 'example', false);
  players[1].emit({ playbackState: 'failed' });
  assert.equal(logs.at(-1), 'failed');
  audio.play(1, 'prompt', false);
  audio.stop();
  players[2].emit({ playbackState: 'failed' });
  assert.equal(logs.at(-1), 'idle');
  assert.ok(players.every((p) => p.removes === 1));
});

test('stalled loaded audio times out only when playback stops progressing', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { logs, players, audio } = fixture();
  audio.play(1, 'prompt', false);
  t.mock.timers.tick(5000);
  players[0].emit({ currentTime: 3 });
  t.mock.timers.tick(5000);
  assert.equal(logs.at(-1), 'prompt');
  players[0].emit({ currentTime: 3 });
  t.mock.timers.tick(1001);
  assert.equal(logs.at(-1), 'failed');
  assert.equal(players[0].removes, 1);
});

test('clinical worksheet stays synchronized with all authored items and clip hashes', async () => {
  const { execFileSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const generated = execFileSync(process.execPath, [
    fileURLToPath(new URL('./review.mjs', import.meta.url)),
  ]);
  assert.deepEqual(generated, read('review/worksheet.md'));
  for (const item of items) assert.ok(generated.includes(item.exercise_id));
});
