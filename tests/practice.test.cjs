const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const dir = mkdtempSync(
  require('node:path').join(require('node:os').tmpdir(), 'practice-'),
);
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
require('node:child_process').execFileSync(process.execPath, [
  require.resolve('typescript/bin/tsc'),
  'src/practice/deck.ts',
  'src/practice/single.ts',
  'src/practice/interop.ts',
  'src/practice/checkpoint.ts',
  '--outDir',
  dir,
  '--strict',
  '--skipLibCheck',
  '--resolveJsonModule',
  '--esModuleInterop',
  '--module',
  'commonjs',
  '--target',
  'es2020',
]);
const { begin, advance, importMatching, playbackGate, complete } = require(
  dir + '/runtime',
);
const { deck } = require(dir + '/deck');
const drafts = require(dir + '/matching.json');
const run = (kind, ...events) => {
  const item = deck.items.find((i) => i.response.kind === kind);
  const pack = { ...deck, items: [item] };
  return events.reduce(
    (s, e) =>
      advance(pack, s, {
        itemId: item.id,
        ...(typeof e === 'string' ? { type: e } : e),
      }),
    begin(),
  );
};
const tap = (id) => ({ type: 'tap', id });
const tried = { type: 'finish', rating: 'tried' };
test('draft only, unique identities and no video timing', () => {
  assert.equal(deck.publishable, false);
  assert.equal(deck.review, 'pending');
  assert.equal(new Set(deck.items.map((i) => i.id)).size, 22);
  assert.ok(!JSON.stringify(deck).includes('responseSeconds'));
});
test('reject ambiguous, broken and mislabelled drafts', () => {
  const [a, b] = drafts;
  for (const invalid of [
    null,
    { ...a, publishable: true },
    { ...a, review: 'approved' },
    { ...a, left: [a.left[0], a.left[0], a.left[2]] },
    { ...a, relationships: a.relationships.map((l) => ({ ...l, to: 'r0' })) },
    { ...b, items: b.items.map((i) => ({ ...i, groupId: 'a' })) },
  ])
    assert.throws(() => importMatching(invalid));
});
for (const item of deck.items.slice(0, 2)) {
  const r = item.response;
  test(
    r.kind + ' preserves IDs, supports undo and ignores duplicate taps',
    () => {
      const events = r.links.flatMap((l) => [
        tap(l.from),
        tap(l.to),
        tap(l.to),
      ]);
      assert.equal(complete(r, run(r.kind, ...events).round), true);
      assert.equal(complete(r, run(r.kind, ...events, 'undo').round), false);
      assert.equal(
        run(r.kind, ...events, 'finish', 'finish').attempts.length,
        1,
      );
    },
  );
}
test('listen waits for actual delivery, replay is neutral, text is supported', () => {
  assert.deepEqual(run('listen', 'failed', tap('pear')).round.done, []);
  assert.equal(
    run('listen', 'stimulusDone', 'stimulusDone', tap('pear'), 'finish')
      .attempts[0].result,
    'independent',
  );
  assert.equal(
    run('listen', 'failed', 'reveal', tap('pear'), 'finish').attempts[0].result,
    'supported',
  );
});
test('completed answer audio coalesces, unscored stays neutral', () => {
  assert.equal(
    run('name', 'answerDone', 'answerDone', tried).attempts[0].result,
    'supported',
  );
  assert.equal(
    run('name', 'answerDone', 'finish').attempts[0].result,
    'unscored',
  );
  assert.equal(run('name', 'failed', tried).attempts[0].usedCue, false);
});
test('late callbacks, failures, stop and replacement cannot deliver cues', () => {
  const g = playbackGate();
  let delivered = 0,
    failed = 0;
  const start = () =>
    g.begin(
      () => delivered++,
      () => failed++,
    );
  const a = start(),
    b = start();
  a.onDone();
  b.onStopped();
  b.onDone();
  const c = start();
  g.cancel();
  c.onDone();
  const d = start();
  d.onError();
  d.onDone();
  assert.deepEqual([delivered, failed], [0, 2]);
  const e = start();
  e.onDone();
  e.onDone();
  assert.equal(delivered, 1);
});
for (const kind of ['sequence', 'spell']) {
  test(kind + ' requires correct order and retains support after undo', () => {
    const r = deck.items.find((i) => i.response.kind === kind).response;
    const events = r.order.map(tap);
    assert.equal(
      run(kind, events[1], ...events, 'undo', events.at(-1), 'finish')
        .attempts[0].result,
      'supported',
    );
  });
}
test('skip, double-submit and no raw answers or profile fields', () => {
  const event = { type: 'finish', rating: 'skip', itemId: deck.items[0].id };
  const s = advance(deck, begin(), event);
  assert.equal(advance(deck, s, event), s);
  assert.deepEqual(s.attempts, [
    {
      itemId: event.itemId,
      modality: 'pairs',
      result: 'skipped',
      answerPlayed: false,
      usedCue: false,
      heard: false,
    },
  ]);
  assert.equal(
    run('read', tap('six'), tap('nine'), 'finish').attempts[0].result,
    'supported',
  );
  assert.equal(run('repeat', 'finish').attempts[0].result, 'unscored');
});
test('final cue after hint and direct Hear it record the same delivered answer', () => {
  const direct = run('name', 'answerDone', tried).attempts[0];
  assert.equal(direct.answerPlayed, true);
  assert.deepEqual(
    run('name', 'hint', 'answerDone', tried).attempts[0],
    direct,
  );
  assert.equal(
    run('name', 'hint', 'failed', tried).attempts[0].answerPlayed,
    false,
  );
});
test('retry does not invent a delivered cue', () => {
  const a = run('read', tap('six'), tap('nine'), 'finish').attempts[0];
  assert.equal(a.usedCue, false);
  assert.equal(a.result, 'supported');
});
const { restore, encode, checkpointQueue } = require(dir + '/checkpoint');
const { spokenReport, speechSupport } = require(dir + '/interop');
const vectors = require('../docs/practice/compatibility.json');
test('HealStroke vocabulary does not turn taps, unsupported values or unscored work into speech', () => {
  for (const [trial, expected] of vectors.speech)
    assert.equal(speechSupport(trial), expected);
  for (const [kind, events, rating, result, spoken] of vectors.practice) {
    const a = run(kind, ...events, { type: 'finish', rating }).attempts[0];
    assert.equal(a.result, result);
    assert.equal(spokenReport(a), spoken);
  }
});
test('round trip every activity and partial step, keeping selection, cue use and retries', () => {
  let state = begin();
  const next = (action) => {
    state = advance(deck, state, action);
    const raw = encode(deck, state, 'version');
    assert.ok(raw.length < 1900);
    assert.ok(!raw.includes('key') && !raw.includes('pear'));
    const restored = restore(deck, 'version', raw);
    assert.equal(encode(deck, restored, 'version'), raw);
    state = restored;
  };
  for (const item of deck.items) {
    const r = item.response;
    if (r.kind === 'listen' || r.kind === 'directions')
      next({ type: 'stimulusDone' });
    if ('options' in r) next(tap(r.target));
    if ('links' in r)
      for (const link of r.links) {
        next(tap(link.from));
        next(tap(link.to));
      }
    if ('steps' in r) for (const step of r.steps) next(tap(step.target));
    if ('order' in r) for (const id of r.order) next(tap(id));
    if ('answer' in r) next({ type: 'hint' });
    else assert.ok(complete(r, state.round), item.id);
    state = advance(deck, state, {
      type: 'finish',
      itemId: item.id,
      rating: 'tried',
    });
    assert.equal(
      state.attempts.at(-1).result,
      'answer' in r ? 'supported' : 'independent',
    );
  }
  assert.equal(state.attempts.length, 22);
  assert.throws(() => restore(deck, 'version', encode(deck, state, 'version')));
});
test('checkpoint excludes UI text and rejects stale, malformed and impossible state', () => {
  const s = run('pairs', tap('l0'), tap('r1'));
  s.round.message = 'private phrase';
  const raw = encode(deck, s, 'v');
  assert.ok(!raw.includes('private'));
  assert.equal(restore(deck, 'v', raw).round.supported, true);
  assert.throws(() => restore(deck, 'v2', raw));
  for (const bad of [
    '{',
    raw.replace('[],0', '[],99'),
    raw + ' ',
    JSON.stringify([1, 'v', [], [false, false, false, true, false, [], '']]),
  ])
    assert.throws(() => restore(deck, 'v', bad));
});
test('offline writes serialize across remounts, deletion and storage failure', async () => {
  const memory = new Map();
  const q = checkpointQueue({
    read: async (k) => memory.get(k) ?? null,
    write: async (k, v) => {
      await new Promise((r) => setTimeout(r, 5));
      if (v === 'fail') throw Error('locked');
      memory.set(k, v);
    },
    clear: async (k) => memory.delete(k),
  });
  await Promise.all([
    q.save('one', 'old'),
    q.save('one', 'new'),
    q.save('two', 'other'),
  ]);
  assert.equal(await q.read('one'), 'new');
  await assert.rejects(q.save('one', 'fail'));
  await Promise.all([q.save('one', 'retry'), q.save('one', null)]);
  assert.equal(await q.read('one'), null);
  assert.equal(await q.read('two'), 'other');
});
test('spoken directions need completed audio or a supported reveal, undo keeps cue evidence', () => {
  assert.deepEqual(run('directions', 'failed', tap('key')).round.done, []);
  assert.equal(
    run(
      'directions',
      'reveal',
      tap('key'),
      tap('book'),
      'undo',
      tap('book'),
      'finish',
    ).attempts[0].result,
    'supported',
  );
  assert.equal(
    run(
      'features',
      tap('paper'),
      tap('metal'),
      tap('lock'),
      tap('pocket'),
      'finish',
    ).attempts[0].result,
    'supported',
  );
});

test('every audible prompt resolves to a local pending clip without device speech or network', () => {
  const fs = require('node:fs');
  const src = fs.readFileSync('src/practice/offline.ts', 'utf8');
  assert.doesNotMatch(src, /https?:|fetch\(|expo-speech/);
  const emitted = require('typescript').transpileModule(src, {
    compilerOptions: { module: 1, target: 8 },
  }).outputText;
  let catalog;
  const exports = {};
  const mock = (path) => {
    if (path.endsWith('.mp3')) {
      const bytes = fs.readFileSync('src/practice/' + path);
      assert.ok(bytes.length > 1000);
      return bytes.length;
    }
    if (path === './listen/clips') return { clips: { cup: [11], shoe: [12] } };
    if (path === './pronunciation/playback')
      return {
        createPlayback: (_a, _b, _c, c) => {
          catalog = c;
          return {};
        },
      };
    if (path === './pronunciation/native') return {};
    throw Error(path);
  };
  new Function('require', 'exports', '__DEV__', emitted)(mock, exports, true);
  exports.offlinePlayer();
  const labels = new Set();
  for (const { response: r } of deck.items) {
    if ('answer' in r) labels.add(r.answer);
    if ('instruction' in r) labels.add(r.instruction);
    if ('left' in r)
      for (const t of [...r.left, ...r.right]) labels.add(t.label);
    if (r.kind === 'listen')
      labels.add(r.options.find((t) => t.id === r.target).label);
  }
  for (const text of labels)
    assert.equal(
      catalog.clips.filter(
        (c) =>
          c.text === text &&
          c.locale === deck.locale &&
          c.asset > 0 &&
          c.review === 'pending',
      ).length,
      1,
      text,
    );
  assert.equal(catalog.clips.length, labels.size);
});
test('review manifest links each phrase to the same local asset as Metro', () => {
  const fs = require('node:fs');
  const manifest = require('../src/practice/audio/manifest.json');
  const source = fs.readFileSync('src/practice/offline.ts', 'utf8');
  const lines = source
    .split('\n')
    .filter((l) => l.includes('require(') || l.includes('clips.'));
  assert.equal(lines.length, Object.keys(manifest).length);
  for (const [text, file] of Object.entries(manifest)) {
    const expression = file.endsWith('.wav')
      ? 'clips.' + text.toLowerCase() + '[0]'
      : "require('./" + file + "')";
    const line = lines.find((l) => l.includes(expression));
    assert.equal(line?.trim().split(':')[0].replaceAll("'", ''), text);
    assert.ok(fs.statSync('src/practice/' + file).size > 1000);
  }
});

const { singlePack, startVisit, stepVisit, singleOutcome } = require(
  dir + '/single',
);
const { SaveConflict } = require(dir + '/checkpoint');
test('a stale mount cannot replace or delete another visit, including after a clear', async () => {
  let value = null;
  const storage = checkpointQueue({
    read: async () => value,
    write: async (_, v) => {
      value = v;
    },
    clear: async () => {
      value = null;
    },
  });
  const a = await storage.open('same');
  const b = await storage.open('same');
  await a.save('first');
  await assert.rejects(b.save('second'), SaveConflict);
  await assert.rejects(b.save(null), SaveConflict);
  const c = await storage.open('same');
  assert.equal(c.raw, 'first');
  await c.save(null);
  await assert.rejects(a.save('retry-old'), SaveConflict);
  assert.equal(value, null);
});
test('failed writes do not move the revision and fast updates stay in order', async () => {
  let value = 'initial',
    locked = true;
  const storage = checkpointQueue({
    read: async () => value,
    write: async (_, v) => {
      if (locked) throw Error('locked');
      value = v;
    },
    clear: async () => {
      value = null;
    },
  });
  const visit = await storage.open('one');
  await assert.rejects(visit.save('edit'), /locked/);
  locked = false;
  await Promise.all([visit.save('edit'), visit.save('next'), visit.save(null)]);
  assert.equal(value, null);
});
test('all 22 isolated launches preserve the full deck and use one skip with no extra data', () => {
  const original = JSON.stringify(deck);
  for (const { id } of deck.items) {
    const one = singlePack(deck, id);
    assert.equal(one.items.length, 1);
    const start = startVisit();
    assert.equal(singleOutcome(start), undefined);
    const finished = stepVisit(one, start, id, {
      type: 'finish',
      itemId: id,
      rating: 'skip',
    });
    assert.deepEqual(singleOutcome(finished), {
      result: 'skip',
      clues: 0,
      replays: 0,
    });
    assert.equal(stepVisit(one, finished, id, { type: 'hint' }), finished);
  }
  assert.equal(JSON.stringify(deck), original);
  assert.throws(() => singlePack(deck, 'unknown'));
  assert.throws(() =>
    singlePack(
      { ...deck, items: [deck.items[0], deck.items[0]] },
      deck.items[0].id,
    ),
  );
});
test('single activity differentiates completed neutral replays, failed audio and support', () => {
  const play = (id, actions) =>
    actions.reduce(
      (s, e) =>
        stepVisit(
          singlePack(deck, id),
          s,
          id,
          typeof e === 'string' ? { type: e } : e,
        ),
      startVisit(),
    );
  const finish = (id) => ({ type: 'finish', itemId: id });
  const listening = play('listen-1', [
    'failed',
    'stimulusDone',
    'stimulusDone',
    tap('pear'),
    finish('listen-1'),
  ]);
  assert.deepEqual(singleOutcome(listening), {
    result: 'independent',
    clues: 0,
    replays: 1,
  });
  const naming = play('name-1', [
    'hint',
    'hint',
    'answerDone',
    'answerDone',
    { ...finish('name-1'), rating: 'tried' },
  ]);
  assert.deepEqual(singleOutcome(naming), {
    result: 'supported',
    clues: 2,
    replays: 0,
  });
});
test('late audio and double-finish assistance cannot spill into the next prompt', () => {
  const id = deck.items[0].id;
  const next = stepVisit(deck, startVisit(), id, {
    type: 'finish',
    itemId: id,
    rating: 'skip',
  });
  for (const type of [
    'failed',
    'assisted',
    'answerDone',
    'stimulusDone',
    'hint',
    'reveal',
  ])
    assert.equal(stepVisit(deck, next, id, { type }), next);
  assert.deepEqual(next.session.round, begin().round);
});
test('topic picker covers the deck exactly once, in short lists', () => {
  const { topics, forTopic } = require(dir + '/single');
  const lists = Object.keys(topics).map((topic) => forTopic(deck, topic));
  assert.ok(lists.every((list) => list.length > 0 && list.length <= 5));
  assert.deepEqual(
    lists
      .flat()
      .map((i) => i.id)
      .sort(),
    deck.items.map((i) => i.id).sort(),
  );
});
test('partner help persists without creating a cue or changing skipped or unrated responses', () => {
  const pack = singlePack(deck, 'name-1');
  const helped = stepVisit(pack, startVisit(), 'name-1', { type: 'assisted' });
  const restored = restore(pack, 'v', encode(pack, helped.session, 'v'));
  for (const [rating, result] of [
    ['skip', 'skipped'],
    ['tried', 'supported'],
    [undefined, 'unscored'],
  ]) {
    const attempt = advance(pack, restored, {
      type: 'finish',
      itemId: 'name-1',
      rating,
    }).attempts[0];
    assert.equal(attempt.result, result);
    assert.equal(attempt.usedCue, false);
    assert.equal(attempt.answerPlayed, false);
  }
});
