// Run with the path to the Expo QA export, including --dump-assetmap.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { words, scope } from '../../src/practice/listen/round.ts';

const root = process.argv[2];
assert.ok(root, 'Pass the Expo export directory');
const read = (name) => readFileSync(join(root, name));
const map = Object.values(JSON.parse(read('assetmap.json'))).filter(
  (entry) =>
    entry.type === 'wav' &&
    entry.httpServerLocation.endsWith('/src/practice/listen/' + scope.locale),
);
const { fileMetadata } = JSON.parse(read('metadata.json'));
const expected = words.flatMap((word) => [word, word + '-slow']);
assert.equal(map.length, expected.length);
assert.equal(new Set(map.map((x) => x.hash)).size, expected.length, 'Duplicate audio content');
for (const platform of ['ios', 'android']) {
  const assets = fileMetadata[platform].assets;
  for (const name of expected) {
    const record = map.find((x) => x.name === name);
    assert.ok(record, 'Missing ' + name);
    const path = 'assets/' + record.hash;
    assert.ok(
      assets.some((x) => x.ext === 'wav' && x.path === path),
      platform + ' lacks ' + name,
    );
    const source = new URL(
      '../../src/practice/listen/' + scope.locale + '/' + name + '.wav',
      import.meta.url,
    );
    assert.ok(readFileSync(source).equals(read(path)), platform + ' altered ' + name);
  }
  console.log(platform, expected.length, 'distinct bundled WAVs verified');
}

const production = process.argv[3];
if (production) {
  const release = JSON.parse(readFileSync(join(production, 'metadata.json')));
  const pending = new Set(map.map((entry) => 'assets/' + entry.hash));
  for (const platform of ['ios', 'android']) {
    const assets = release.fileMetadata[platform].assets;
    assert.ok(!assets.some((asset) => pending.has(asset.path)), platform + ' ships pending audio');
    console.log(platform, 'production manifest excludes all pending samples');
  }
}
