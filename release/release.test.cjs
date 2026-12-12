const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const sharp = require('sharp');
const app = require('../app.json').expo;
const eas = require('../eas.json');
const copy = require('./en-US.json');
const read = file => readFileSync(file, 'utf8');

test('separate preview and store artifacts, stable identity and no submit profile', () => {
  assert.equal(app.ios.bundleIdentifier, 'com.aphasay.mobile');
  assert.equal(app.android.package, app.ios.bundleIdentifier);
  assert.equal(eas.build.preview.distribution, 'internal');
  assert.equal(eas.build.preview.android.buildType, 'apk');
  assert.equal(eas.build.simulator.ios.simulator, true);
  assert.equal(eas.build.production.distribution, 'store');
  assert.equal(eas.build.production.android.buildType, 'app-bundle');
  assert.equal(eas.submit, undefined);
});

test('EAS hook rejects either public credential without printing its value', () => {
  assert.equal(require('../package.json').scripts['eas-build-pre-install'], 'node scripts/check-build-env.cjs');
  const run = env => spawnSync(process.execPath, ['scripts/check-build-env.cjs'], { env, encoding: 'utf8' });
  assert.equal(run({}).status, 0);
  for (const name of ['EXPO_PUBLIC_OPENAI_KEY', 'EXPO_PUBLIC_ELEVENLABS_KEY']) {
    const result = run({ [name]: 'test-sentinel' });
    assert.equal(result.status, 1);
    assert.doesNotMatch(result.stdout + result.stderr, /test-sentinel/);
  }
});

test('store field limits and disclosures', () => {
  for (const [key, limit] of Object.entries({ name: 30, appleSubtitle: 30, appleKeywords: 100, playShortDescription: 80, description: 4000 })) {
    assert.ok(copy[key]?.length && Buffer.byteLength(copy[key]) <= limit, key);
  }
  assert.equal(copy.name, app.name);
  assert.match(copy.description, /OpenAI or ElevenLabs/);
  assert.match(copy.description, /cannot diagnose or rule out/);
});

test('onboarding defers microphone and location and provides a profile bypass', () => {
  const screen = name => read('src/screens/onboarding/' + name + 'Screen.tsx');
  const privacy = screen('Permissions');
  assert.doesNotMatch(privacy, /requestMicrophone|requestLocation|All processing happens on your device/);
  assert.match(privacy, /OpenAI/);
  assert.match(privacy, /ElevenLabs/);
  assert.match(privacy, /onPress=\{enableCamera\}/);
  assert.match(screen('ProfileSetup'), /onPress=\{\(\) => navigation.navigate\('Complete'\)\}>\s*Skip profile/);
  assert.doesNotMatch(screen('Complete'), /if something feels wrong/);
});

test('store images and review captures have the expected dimensions', async () => {
  async function check(file, width, height, alpha) {
    const meta = await sharp(file).metadata();
    assert.deepEqual([meta.format, meta.width, meta.height, meta.hasAlpha], ['png', width, height, alpha], file);
  }
  await check(app.ios.icon, 1024, 1024, false);
  await check('release/play-icon.png', 512, 512, true);
  await check('release/play-feature.png', 1024, 500, false);
  for (const [w, h] of [[1080, 1920], [1320, 2868], [2064, 2752]]) {
    for (const screen of ['Permissions', 'Phrases', 'Role']) {
      await check('release/previews/' + w + '-' + screen + '.png', w, h, false);
    }
  }
});

const plist = 'ios/AphaSay/Info.plist';
const manifest = 'android/app/src/main/AndroidManifest.xml';
const native = file => ({ skip: !process.env.REQUIRE_NATIVE && !existsSync(file) && 'Run expo prebuild first' });

test('generated iOS purpose strings match the audited set', native(plist), () => {
  const info = require('@expo/plist').default.parse(read(plist));
  const keys = Object.keys(info).filter(key => key.endsWith('UsageDescription'));
  assert.deepEqual(keys.sort(), ['NSCameraUsageDescription', 'NSLocationWhenInUseUsageDescription', 'NSMicrophoneUsageDescription']);
  for (const key of keys) assert.equal(info[key], app.ios.infoPlist[key]);
});

test('generated Android manifest blocks unused permissions and backups', native(manifest), () => {
  const xml = read(manifest);
  assert.match(xml, /android:allowBackup="false"/);
  const tags = xml.match(/<uses-permission\b[^>]*>/g);
  const granted = tags.filter(tag => !tag.includes('tools:node="remove"')).map(tag => tag.match(/android:name="android.permission.([^"]+)"/)[1]);
  assert.deepEqual(granted.sort(), ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'CAMERA', 'INTERNET', 'MODIFY_AUDIO_SETTINGS', 'RECORD_AUDIO', 'VIBRATE']);
  for (const name of ['ACCESS_BACKGROUND_LOCATION', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE', 'SYSTEM_ALERT_WINDOW']) {
    assert.ok(tags.some(tag => tag.includes('.' + name + '"') && tag.includes('tools:node="remove"')), name);
  }
});

test('later profile setup creates a missing profile and updates an existing one', () => {
  const ts = require('typescript');
  const React = require('react');
  const source = read('src/screens/aphasay/PatientProfileSetupScreen.tsx');
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } });
  for (const profile of [null, { name: 'Original' }]) {
    const calls = [];
    const state = { profile, initializeProfile: value => calls.push(['create', value]), updateProfile: value => calls.push(['update', value]) };
    const modules = {
      react: { ...React, useState: () => ['  Sam  ', () => {}] },
      'react-native': { ScrollView: 'ScrollView', StyleSheet: { create: s => s } },
      'react-native-paper': { Text: 'Text', Button: 'Button', TextInput: { Icon: 'Icon' } },
      '../../theme': { Spacing: {}, useAppTheme: () => ({ colors: {} }) },
      '../../stores/useProfileStore': { useProfileStore: select => select(state) },
    };
    const screen = {};
    require('node:vm').runInNewContext(outputText, { exports: screen, require: name => modules[name] });
    const tree = screen.PatientProfileSetupScreen({ navigation: { goBack: () => calls.push('back') } });
    tree.props.children.find(child => child.type === 'Button').props.onPress();
    assert.deepEqual(JSON.parse(JSON.stringify(calls)), [profile ? ['update', { name: 'Sam' }] : ['create', 'Sam'], 'back']);
  }
});
