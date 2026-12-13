// Generated review files contain authored practice clips only, never session data.
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');
const { catalog } = require('./pronunciation-catalog.cjs');
const items = catalog().map(({ file, ...clip }) => {
  const audio = readFileSync(join(__dirname, '..', file));
  const mime = file.endsWith('.wav') ? 'audio/wav' : 'audio/mpeg';
  return {
    ...clip,
    sha256: createHash('sha256').update(audio).digest('hex'),
    src: 'data:' + mime + ';base64,' + audio.toString('base64'),
  };
});
const template = readFileSync(
  join(__dirname, 'pronunciation-review.html'),
  'utf8',
);
const data = JSON.stringify(items).replaceAll('<', '\\u003c');
writeFileSync(
  process.argv[2] || 'AphaSay-review.html',
  template.replace('/*RECORDINGS*/[]', () => data),
);
console.log('Exported', items.length, 'clips for offline listening');
