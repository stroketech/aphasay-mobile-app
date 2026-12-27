const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const vm = require('node:vm');
const { outputText } = ts.transpileModule(
  readFileSync(resolve(__dirname, '../src/app/startupTasks.ts'), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
);
const exportsForTest = {};
vm.runInNewContext(outputText, { exports: exportsForTest, Promise });
const { settleStartupTasks } = exportsForTest;

test('synchronous native errors cannot prevent independent startup operations', async () => {
  const called = [];
  await settleStartupTasks([
    () => { called.push('font'); throw new Error('synthetic sensitive value'); },
    async () => { called.push('auth'); },
    () => { called.push('seed'); },
  ]);
  assert.deepEqual(called, ['font', 'auth', 'seed']);
});

test('rejected secure storage promise settles without unhandled rejection', async () => {
  const called = [];
  await settleStartupTasks([
    () => Promise.reject(new Error('synthetic secure storage failure')),
    () => { called.push('auth'); return Promise.resolve(); },
  ]);
  assert.deepEqual(called, ['auth']);
});

test('a stalled optional operation does not block the other startup task', async () => {
  let release;
  const seen = [];
  const stalled = new Promise((resolve) => { release = resolve; });
  const pending = settleStartupTasks([
    () => stalled,
    () => { seen.push('auth'); },
    () => { seen.push('fonts'); },
  ]);
  await Promise.resolve();
  assert.deepEqual(seen, ['auth', 'fonts']);
  release();
  await pending;
});

test('App schedules font, auth, and optional key initialization inside isolated effect', () => {
  const app = readFileSync(resolve(__dirname, '../App.tsx'), 'utf8');
  assert.match(app, /useEffect\(\(\) => \{\s*void settleStartupTasks\(\[\s*restoreSession,\s*seedKeysFromEnv,\s*\(\) => Font\.loadAsync/);
  assert.doesNotMatch(app, /console\.error\("\[fonts\]/);
});
