import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { STARTUP_FAILURE_TITLE } from './startupFallback.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function read(name: string): string {
  return readFileSync(join(root, name), 'utf8');
}

test('root layout wraps the app tree in ErrorBoundary', () => {
  const layout = read('app/_layout.tsx');
  assert.match(layout, /import \{ ErrorBoundary \} from '\.\.\/components\/ErrorBoundary'/);
  assert.match(layout, /<ErrorBoundary>/);
  assert.match(layout, /<\/ErrorBoundary>/);
  const boundary = read('components/ErrorBoundary.tsx');
  assert.match(boundary, /getDerivedStateFromError/);
  assert.match(boundary, /testID="error-boundary"/);
  assert.match(boundary, /testID="error-boundary-retry"/);
});

test('index.ts catches root load failure and registers a fallback', () => {
  const src = read('index.ts');
  assert.match(src, /require\('expo-router\/entry'\)/);
  assert.match(src, /catch \(error\)/);
  assert.match(src, /registerStartupFallback/);
  assert.match(src, /AppRegistry\.registerComponent\('main'/);
  assert.equal(STARTUP_FAILURE_TITLE.includes('could not start'), true);
});

test('native OneSignal, AdMob, and IAP modules are not imported at module top level from startup paths', () => {
  const onesignal = read('lib/onesignal.ts');
  assert.match(onesignal, /await import\('react-native-onesignal'\)/);
  assert.doesNotMatch(onesignal, /^import \{ OneSignal \} from 'react-native-onesignal'/m);

  const remote = read('lib/ads/remoteConfig.ts');
  assert.doesNotMatch(remote, /^import \{ TestIds \} from 'react-native-google-mobile-ads'/m);
  assert.match(remote, /await import\('@react-native-firebase\/remote-config'\)/);

  const purchases = read('lib/purchases.ts');
  assert.match(purchases, /import\('expo-iap'\)/);
  assert.doesNotMatch(purchases, /^import .* from 'expo-iap'/m);

  const init = read('lib/ads/init.ts');
  assert.match(init, /await import\('react-native-google-mobile-ads'\)/);
  assert.doesNotMatch(init, /^import .* from 'react-native-google-mobile-ads'/m);

  const analytics = read('lib/analytics.ts');
  assert.match(analytics, /await import\('@react-native-firebase\/analytics'\)/);
});
