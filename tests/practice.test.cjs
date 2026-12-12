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
  assert.equal(new Set(deck.items.map((i) => i.id)).size, 8);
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
