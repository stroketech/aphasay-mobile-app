import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestPractice } from './progression.mjs';

const base = { locale:'en-US',version:'v1',modality:'tap' };
const scope = { ...base,now:2000000000,sessionId:'today' };
const catalog = [
  { ...base,id:'01',concept:'word-finding',requires:[] },
  { ...base,id:'02',concept:'word-finding',requires:[] },
  { ...base,id:'03',concept:'word-finding',requires:[] },
  { ...base,id:'04',concept:'sentence-building',requires:['word-finding'] },
];
const row = (itemId,result,extra={}) => ({ ...base,itemId,result,at:scope.now-1000,sessionId:'prior',...extra });
const suggest = history => suggestPractice(catalog,history,scope);
test('cold-start suggestion is an authored eligible item', () => assert.deepEqual(suggest([]),{itemId:'01',reason:'unseen-example'}));
test('recent supported response suggests a different example, despite later skip', () =>
  assert.deepEqual(suggest([row('01','skipped',{at:scope.now}),row('01','supported')]),{itemId:'02',reason:'optional-review'}));
test('two independent successes on separate sessions unlock next concept', () =>
  assert.deepEqual(suggest([row('01','independent'),row('02','independent',{sessionId:'earlier'})]),{itemId:'04',reason:'unseen-example'}));
test('two successes in same session cannot unlock next concept', () =>
  assert.deepEqual(suggest([row('01','independent'),row('02','independent')]),{itemId:'03',reason:'unseen-example'}));
test('neutral access events and another modality/version or locale do not create evidence', () =>
  assert.deepEqual(suggest([row('01','unscored'),row('02','supported',{modality:'spoken'}),row('03','independent',{version:'v0'}),row('04','independent',{locale:'zh-CN'})]),{itemId:'01',reason:'unseen-example'}));
test('latest independent response supersedes past not-yet on the same item', () =>
  assert.deepEqual(suggest([row('01','not-yet'),row('01','independent',{at:scope.now})]),{itemId:'02',reason:'unseen-example'}));
test('no automatic repeat within the same session', () =>
  assert.deepEqual(suggest([row('01','not-yet',{sessionId:'today'})]),{itemId:'02',reason:'unseen-example'}));
test('no optional-review escalation based on stale history', () =>
  assert.deepEqual(suggest([row('01','not-yet',{at:0})]),{itemId:'02',reason:'unseen-example'}));
test('a pass within the active session does not cause the same card to return', () =>
  assert.deepEqual(suggest([row('01','skipped',{sessionId:'today'})]),{itemId:'02',reason:'unseen-example'}));
test('a locked concept cannot hide another actionable review', () =>
  assert.deepEqual(suggest([row('04','not-yet',{at:scope.now}),row('01','supported')]),{itemId:'02',reason:'optional-review'}));
