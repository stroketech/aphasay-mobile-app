// Pipe stdout to an offline review fixture. No device stores or user input.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aphasay-review-'));
try {
  execFileSync(
    process.execPath,
    [
      require.resolve('typescript/bin/tsc'),
      'src/practice/deck.ts',
      '--outDir',
      dir,
      '--skipLibCheck',
      '--strict',
      '--resolveJsonModule',
      '--esModuleInterop',
      '--module',
      'commonjs',
      '--target',
      'es2020',
    ],
    { cwd: root },
  );
  const { deck } = require(path.join(dir, 'deck.js'));
  assert.equal(deck.publishable, false);
  assert.equal(deck.review, 'pending');
  const assets = Object.entries(
    require('../src/practice/audio/manifest.json'),
  ).map(([text, file]) => {
    assert.match(file, /^(audio\/[a-z]+\.mp3|listen\/en-US\/(cup|shoe)\.wav)$/);
    const bytes = fs.readFileSync(path.join(root, 'src/practice', file));
    return {
      text,
      file,
      locale: deck.locale,
      review: 'pending',
      sha256: createHash('sha256').update(bytes).digest('hex'),
    };
  });
  const compatibility = require('../docs/practice/compatibility.json');
  process.stdout.write(
    JSON.stringify(
      { format: 'aphasay-review-v1', deck, assets, compatibility },
      null,
      2,
    ) + '\n',
  );
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
