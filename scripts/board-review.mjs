// Offline human listening worksheet. Only the authored library is included.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { defaults } from '../src/screens/aphasay/board.ts';
const dir = new URL('../src/screens/aphasay/boardAudio/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8'));
const rows = defaults.map(({ id, text, symbol, group }) => {
  const { sha256, spoken, text: expected } = manifest[id];
  const audio = readFileSync(new URL(id + '.mp3', dir));
  assert.equal(expected, text);
  assert.equal(createHash('sha256').update(audio).digest('hex'), sha256);
  return {
    id,
    text,
    symbol,
    group,
    spoken,
    sha256,
    src: 'data:audio/mpeg;base64,' + audio.toString('base64'),
  };
});
const template = readFileSync(new URL('./board-review.html', import.meta.url), 'utf8');
writeFileSync(
  process.argv[2] ?? 'AphaSay-listening-review.html',
  template.replace('/*CLIPS*/', () => JSON.stringify(rows).replaceAll('<', '\\u003c')),
);
