import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { resolveOneSignalAppId } from './onesignalAppId.ts';

const APP_ID = '0fb21ec1-ad29-4729-a7e7-497250ef2aef';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function read(name: string): string {
  return readFileSync(join(root, name), 'utf8');
}

test('build env wins when it is a real app id', () => {
  assert.equal(resolveOneSignalAppId(`  ${APP_ID}  `, 'other'), APP_ID);
});

test('empty or PENDING env falls back to app config', () => {
  assert.equal(resolveOneSignalAppId(undefined, APP_ID), APP_ID);
  assert.equal(resolveOneSignalAppId('', APP_ID), APP_ID);
  assert.equal(resolveOneSignalAppId('  ', APP_ID), APP_ID);
  assert.equal(resolveOneSignalAppId('PENDING', APP_ID), APP_ID);
  assert.equal(resolveOneSignalAppId('pending', `  ${APP_ID}  `), APP_ID);
});

test('missing and PENDING values resolve to empty', () => {
  assert.equal(resolveOneSignalAppId(undefined, undefined), '');
  assert.equal(resolveOneSignalAppId('PENDING', 'pending'), '');
  assert.equal(resolveOneSignalAppId('', '  '), '');
});

test('eas.json sets the public app id on development, preview, and production', () => {
  const eas = JSON.parse(read('eas.json'));
  for (const profile of ['development', 'preview', 'production'] as const) {
    assert.equal(eas.build[profile].env.EXPO_PUBLIC_ONESIGNAL_APP_ID, APP_ID);
  }
  assert.equal(eas.build.production.environment, 'production');
  assert.equal(eas.build.production.env.EXPO_PUBLIC_RC_IOS_KEY, undefined);
});

test('app.json extra is the startup fallback and the OneSignal plugin stays in production mode', () => {
  const app = JSON.parse(read('app.json'));
  assert.equal(app.expo.extra.oneSignalAppId, APP_ID);
  const plugin = app.expo.plugins.find(
    (entry: unknown) => Array.isArray(entry) && entry[0] === 'onesignal-expo-plugin',
  );
  assert.deepEqual(plugin, ['onesignal-expo-plugin', { mode: 'production' }]);
});

test('startup still initializes OneSignal only after consent', () => {
  const src = read('lib/onesignal.ts');
  assert.match(src, /OneSignal\.setConsentRequired\(true\)/);
  assert.match(src, /OneSignal\.initialize\(appId\)/);
  assert.match(src, /OneSignal\.setConsentGiven\(true\)/);
  assert.match(src, /OneSignal\.Notifications\.requestPermission\(true\)/);
  assert.match(src, /if \(\(await AsyncStorage\.getItem\(CONSENT_KEY\)\) === 'yes'\) await start\(\)/);
  assert.match(src, /await import\('react-native-onesignal'\)/);
  assert.doesNotMatch(src, /^import \{ OneSignal \} from 'react-native-onesignal'/m);
  const layout = read('context/AppEffects.tsx');
  assert.match(layout, /initOneSignal\(\)/);
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.dependencies['onesignal-expo-plugin']);
  assert.ok(pkg.dependencies['react-native-onesignal']);
});
