// Run against a development Expo export with --dump-assetmap for both platforms.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { createHash } = require('node:crypto');
const { catalog } = require('./pronunciation-catalog.cjs');
const dir = resolve(process.argv[2] || 'dist');
const map = Object.values(require(join(dir, 'assetmap.json')));
const metadata = require(join(dir, 'metadata.json')).fileMetadata;
const manifest = require('../assets/pronunciation/es-419/manifest.json');
const clips = catalog();
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
for (const locale of ['en-US', 'es-419']) {
  const subset = clips.filter((c) => c.locale === locale);
  assert.equal(new Set(subset.map((c) => c.id)).size, 17);
  for (const platform of ['ios', 'android']) {
    const files = metadata[platform].assets;
    for (const { file, text } of subset) {
      const asset = map.find((entry) =>
        entry.files.some((name) =>
          name.replaceAll('\\', '/').endsWith('/' + file),
        ),
      );
      assert.ok(asset, 'Missing Metro asset ' + file);
      const entry = files.find(
        (f) => f.ext === asset.type && f.path === 'assets/' + asset.hash,
      );
      assert.ok(entry, platform + ' missing ' + file);
      const digest = hash(readFileSync(join(dir, entry.path)));
      assert.equal(
        digest,
        hash(readFileSync(join(__dirname, '..', file))),
        file,
      );
      if (locale === 'es-419')
        assert.equal(digest, manifest[text].sha256, file);
    }
    console.log(platform, locale, subset.length, 'clips verified');
  }
}
