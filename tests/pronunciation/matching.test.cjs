const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..');
const base = path.join(root, 'src/practice');
const folder = path.join(root, 'assets/pronunciation/es-419');
const manifest = require(path.join(folder, 'manifest.json'));
const assets = [''];

// Exercise the actual Metro require bindings with numeric local asset IDs.
function load(file) {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  function local(name) {
    const resolved = path.resolve(path.dirname(file), name);
    assert.ok(resolved.startsWith(root + path.sep));
    if (/\.(wav|mp3)$/.test(name)) {
      assert.ok(fs.statSync(resolved).size > 1024);
      return assets.push(resolved) - 1;
    }
    if (name.endsWith('.json')) return require(resolved);
    if (name.endsWith('/native')) return {};
    return load(resolved + '.ts');
  }
  new Function('exports', 'require', js)(exports, local);
  return exports;
}
const { matchingCatalog } = load(path.join(base, 'pronunciation/matching.ts'));
const { resolveAudio, tileWord } = load(
  path.join(base, 'pronunciation/playback.ts'),
);
const { deck } = load(path.join(base, 'deck.ts'));
const { advance, begin, complete } = load(path.join(base, 'runtime.ts'));
const { assets: recordings } = load(path.join(base, 'offline.ts'));
const { spanish, clips } = matchingCatalog(deck, recordings);

test('matching uses 28 distinct scoped identities and no default-language fallback', () => {
  assert.equal(clips.length, 28);
  assert.equal(new Set(clips.map((c) => c.id + c.locale)).size, 28);
  assert.equal(spanish.locale, 'es-419');
  assert.equal(spanish.publishable, false);
  assert.equal(spanish.review, 'pending');
  assert.equal(spanish.items.length, 2);
  for (const pack of [deck, spanish]) {
    for (const { id, response: r } of pack.items) {
      if (!('left' in r)) continue;
      for (const t of [...r.left, ...r.right]) {
        const word = tileWord(id, t, pack.locale, String(pack.version));
        const clip = resolveAudio(word, clips, [], true);
        assert.equal(resolveAudio(word, clips, []), undefined);
        assert.equal(
          resolveAudio({ ...word, locale: 'es-MX' }, clips, [], true),
          undefined,
        );
        assert.equal(clip.review, 'pending');
        if (pack === spanish)
          assert.equal(
            assets[clip.asset],
            path.join(folder, manifest[t.label].file),
          );
        else assert.equal(clip.asset, recordings[t.label]);
      }
    }
  }
});

test('both Spanish activities complete with original IDs and no mutation of English choices', () => {
  let state = begin();
  for (const [index, item] of spanish.items.entries()) {
    const r = item.response;
    assert.deepEqual(r.links, deck.items[index].response.links);
    assert.notEqual(r.left[0].label, deck.items[index].response.left[0].label);
    for (const { from, to } of r.links) {
      state = advance(spanish, state, { type: 'tap', id: from });
      state = advance(spanish, state, { type: 'tap', id: to });
    }
    assert.equal(complete(r, state.round), true);
    state = advance(spanish, state, { type: 'finish', itemId: item.id });
  }
  assert.equal(state.attempts.length, 2);
  assert.ok(
    state.attempts.every((a) => !a.heard && !a.answerPlayed && !a.usedCue),
  );
});

test('edited source words invalidate the affected translation', () => {
  const changed = structuredClone(deck);
  changed.items[0].response.left[0].label = 'Different';
  const catalog = matchingCatalog(changed, recordings);
  assert.deepEqual(
    catalog.spanish.items.map((t) => t.id),
    [deck.items[1].id],
  );
});

test('17 Spanish recordings match their checksums and contain padded, unclipped mono PCM', () => {
  assert.equal(Object.keys(manifest).length, 17);
  assert.equal(new Set(Object.values(manifest).map((x) => x.sha256)).size, 17);
  for (const { file, sha256, phones } of Object.values(manifest)) {
    const bytes = fs.readFileSync(path.join(folder, file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256);
    assert.ok(phones.trim());
    assert.equal(bytes.readUInt16LE(20), 1);
    assert.equal(bytes.readUInt16LE(22), 1);
    assert.equal(bytes.readUInt32LE(24), 22050);
    assert.equal(bytes.readUInt16LE(34), 16);
    const pcm = bytes.subarray(bytes.indexOf('data') + 8);
    assert.ok(pcm.length > 22050 && pcm.length < 66150);
    assert.ok(pcm.subarray(0, 4000).every((b) => b === 0));
    assert.ok(pcm.subarray(-7000).every((b) => b === 0));
    let power = 0;
    for (let i = 0; i < pcm.length; i += 2) {
      const x = pcm.readInt16LE(i) / 32768;
      assert.ok(Math.abs(x) < 0.9);
      power += x * x;
    }
    const rms = 10 * Math.log10(power / (pcm.length / 2));
    assert.ok(rms > -24 && rms < -18, file);
  }
});

test('Expo audio and camera declarations agree with the lockfile and installed packages', () => {
  const pkg = require('../../package.json');
  const lock = require('../../package-lock.json').packages;
  for (const name of ['react-native-vision-camera', 'expo-audio', 'expo']) {
    assert.equal(pkg.dependencies[name], lock[''].dependencies[name]);
    const installed = require(
      path.join(root, 'node_modules', name, 'package.json'),
    ).version;
    assert.equal(lock['node_modules/' + name].version, installed);
    assert.equal(
      pkg.dependencies[name].replace(/^[~^]/, '').split('.')[0],
      installed.split('.')[0],
    );
  }
  assert.equal(
    pkg.dependencies['expo-audio'],
    require('expo/bundledNativeModules.json')['expo-audio'],
  );
});
