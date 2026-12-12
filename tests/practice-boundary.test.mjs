import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const hooks = registerHooks({ resolve(specifier, context, next) {
  return next(specifier === './model' && context.parentURL?.endsWith('/homeRuntime.ts') ? './model.ts' : specifier, context);
} });
const { practiceEnabled, getPracticeRuntime } = await import('../src/practice/homeRuntime.ts');
hooks.deregister();
import { importMatching } from '../src/practice/runtime.ts';

const source = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');

test('pending examples cannot activate the reviewed practice home', () => {
  assert.equal(typeof importMatching, 'function');
  assert.equal(getPracticeRuntime(), null);
  assert.equal(practiceEnabled(), false);
  assert.match(source('app/RootNavigator.tsx'), /hasAcknowledgedDisclaimer && practiceEnabled\(\) &&/);
  assert.match(source('practice/PracticeEntry.tsx'), /if \(!practiceEnabled\(\)\) return null/);
});

test('the practice home and development previews have distinct destinations', () => {
  assert.match(source('app/RootNavigator.tsx'), /name="PracticeHomeSession"/);
  assert.match(source('practice/PracticeEntry.tsx'), /navigate\('PracticeHomeSession'\)/);
  const dashboard = source('screens/dashboard/DashboardScreen.tsx');
  for (const preview of ['EverydayPreview', 'ListenPractice']) {
    assert.ok(dashboard.includes('__DEV__ && <' + preview + ' />'));
  }
  const stack = source('app/stacks/AphaSayStack.tsx');
  assert.match(stack, /__DEV__ && \(\s*<Stack.Screen\s+name="LanguagePractice"/);
});
