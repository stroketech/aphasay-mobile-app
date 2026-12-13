// Local build tool. Only evaluate the checked-in authored pack and its static
// imports, with numeric substitutes for Metro's asset IDs. No user storage.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const base = path.join(root, 'src/practice');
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

function catalog() {
  const { matchingCatalog } = load(
    path.join(base, 'pronunciation/matching.ts'),
  );
  const { deck } = load(path.join(base, 'deck.ts'));
  const { assets: recordings } = load(path.join(base, 'offline.ts'));
  const { samples } = load(path.join(base, 'pronunciation/reviewDeck.ts'));
  return [...matchingCatalog(deck, recordings).clips, ...samples].map(
    ({ asset, ...clip }) => ({
      ...clip,
      file: path.relative(root, assets[asset]).split(path.sep).join('/'),
    }),
  );
}
module.exports = { catalog, load, assets };
