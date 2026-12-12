// Run against a development Expo export with --dump-assetmap for both platforms.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { createHash } = require('node:crypto');
const dir = resolve(process.argv[2] || 'dist');
const map = Object.values(require(join(dir, 'assetmap.json')));
const metadata = require(join(dir, 'metadata.json')).fileMetadata;
const manifest = require('../assets/pronunciation/es-419/manifest.json');
for (const platform of ['ios', 'android']) {
  const files = metadata[platform].assets;
  for (const { file, sha256 } of Object.values(manifest)) {
    const asset = map.find((entry) =>
      entry.files.some((name) =>
        name
          .replaceAll('\\', '/')
          .endsWith('/assets/pronunciation/es-419/' + file),
      ),
    );
    assert.ok(asset, 'Missing Metro asset ' + file);
    const entry = files.find(
      (f) => f.ext === 'wav' && f.path === 'assets/' + asset.hash,
    );
    assert.ok(entry, platform + ' missing ' + file);
    const bytes = readFileSync(join(dir, entry.path));
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      sha256,
      file,
    );
  }
  console.log(platform, Object.keys(manifest).length, 'Spanish WAVs verified');
}
