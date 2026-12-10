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
  // The public RevenueCat iOS SDK key (appl_...) stays baked into every profile; it is a public key.
  for (const profile of ['development', 'preview', 'production'] as const) {
    assert.match(eas.build[profile].env.EXPO_PUBLIC_RC_IOS_KEY, /^appl_/);
  }
  assert.equal(eas.cli.appVersionSource, 'remote');
  assert.equal(eas.build.production.autoIncrement, true);
});

test('app.json extra is the startup fallback and the OneSignal plugin stays in production mode', () => {
  const app = JSON.parse(read('app.json'));
  assert.equal(app.expo.extra.oneSignalAppId, APP_ID);
  const plugin = app.expo.plugins.find(
    (entry: unknown) => Array.isArray(entry) && entry[0] === 'onesignal-expo-plugin',
  );
  assert.ok(plugin, 'onesignal-expo-plugin is configured');
  assert.equal(plugin[1].mode, 'production');
});

test('startup still initializes OneSignal only after consent', () => {
  const src = read('lib/onesignal.ts');
  assert.match(src, /OneSignal\.setConsentRequired\(true\)/);
  assert.match(src, /OneSignal\.initialize\(appId\)/);
  assert.match(src, /OneSignal\.setConsentGiven\(true\)/);
  assert.match(src, /OneSignal\.Notifications\.requestPermission\(true\)/);
  assert.match(src, /if \(\(await AsyncStorage\.getItem\(CONSENT_KEY\)\) === 'yes'\) start\(\)/);
  const layout = read('app/_layout.tsx');
  assert.match(layout, /initOneSignal\(\)/);
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.dependencies['onesignal-expo-plugin']);
  assert.ok(pkg.dependencies['react-native-onesignal']);
});

test('there is exactly one OneSignal module', () => {
  assert.throws(() => read('lib/push.ts'));
  for (const file of ['app/_layout.tsx', 'app/started.tsx', 'app/(tabs)/profile.tsx', 'app/onboarding/reminders.tsx']) {
    assert.doesNotMatch(read(file), /lib\/push/, file);
  }
});
