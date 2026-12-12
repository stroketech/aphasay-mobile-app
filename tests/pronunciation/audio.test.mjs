import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';

// Replace Metro's static asset IDs with file URLs to check the actual tile bindings.
registerHooks({
  load(url, context, next) {
    if (url.endsWith('/reviewDeck.ts')) {
      const code = readFileSync(new URL(url), 'utf8')
        .replace(/require\('([^']+\.wav)'\)/g, "new URL('$1', import.meta.url)");
      return { format: 'module-typescript', source: code, shortCircuit: true };
    }
    return next(url, context);
  }
});
const { englishSamples: samples, samples: allSamples } = await import('../../src/practice/pronunciation/reviewDeck.ts');

const hashes = {
  Sun: 'ea8b3d27bacad925fb091bd16e63df7f0e63de9513cb34e4b1295d024578ef01',
  Moon: '961194e53d026ae69c1bf3d7b2a66cad2b9e1c1bc8e348b91d2b8a828479327e',
  Star: '65a063a533be5325cae18dd7c1eb6c184785f162847da43e3a3081d0bb030672',
};
test('English review deck has three distinct labels', () => {
  assert.deepEqual(samples.map(s => s.text), Object.keys(hashes));
});
for (const sample of samples) {
  test(sample.text + ' matches pinned en-US audio and level limits', () => {
    assert.equal(sample.id, 'sky.' + sample.text.toLowerCase());
    assert.equal(sample.locale, 'en-US');
    assert.equal(sample.review, 'pending');
    const wav = readFileSync(sample.asset);
    assert.equal(createHash('sha256').update(wav).digest('hex'), hashes[sample.text]);
    assert.equal(wav.readUInt32LE(24), 16000);
    assert.equal(wav.readUInt16LE(22), 1);
    assert.equal(wav.readUInt16LE(34), 16);
    const start = wav.indexOf('data') + 8;
    const count = (wav.length - start) / 2;
    let energy = 0, peak = 0;
    for (let i = start; i < wav.length; i += 2) {
      const x = wav.readInt16LE(i) / 32768;
      peak = Math.max(peak, Math.abs(x));
      energy += x * x;
    }
    assert.ok(count >= 16000 && count <= 20000);
    assert.ok(peak < 0.9);
    const rms = 10 * Math.log10(energy / count);
    assert.ok(rms > -20 && rms < -18);
  });
}

test('Spanish sky words bind to their own Latin American recordings', () => {
  const es = allSamples.filter(c => c.locale === 'es-419');
  assert.deepEqual(es.map(c => [c.id, c.text]), [
    ['sky.sun', 'Sol'], ['sky.moon', 'Luna'], ['sky.star', 'Estrella'],
  ]);
  for (const clip of es) {
    assert.equal(clip.review, 'pending');
    assert.equal(clip.asset.pathname.split('/').pop(), clip.text.toLowerCase() + '.wav');
  }
});
