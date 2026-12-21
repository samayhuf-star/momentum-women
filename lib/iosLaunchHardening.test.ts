import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function read(name: string): string {
  return readFileSync(join(root, name), 'utf8');
}

const SDK58_APP_DELEGATE = `internal import Expo
import React
import ReactAppDependencyProvider

@main
class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {
  var window: UIWindow?

  public override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let delegate = ReactNativeDelegate()
    let factory = ExpoReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}
`;

test('installed RNFB packages are app, analytics, and remote-config only', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies['@react-native-firebase/app'] != null, true);
  assert.equal(pkg.dependencies['@react-native-firebase/analytics'] != null, true);
  assert.equal(pkg.dependencies['@react-native-firebase/remote-config'] != null, true);
  assert.equal(pkg.dependencies['@react-native-firebase/crashlytics'], undefined);
});

test('app.json restores static frameworks and forceStaticLinking for installed RNFB pods', () => {
  const app = JSON.parse(read('app.json'));
  const props = app.expo.plugins.find((entry: unknown) => Array.isArray(entry) && entry[0] === 'expo-build-properties');
  assert.equal(props[1].ios.useFrameworks, 'static');
  assert.deepEqual(props[1].ios.forceStaticLinking, ['RNFBApp', 'RNFBAnalytics', 'RNFBRemoteConfig']);
  assert.equal(JSON.stringify(app).includes('RNFBCrashlytics'), false);
});

test('launch hardening plugin injects guarded FirebaseApp.configure(options:)', () => {
  const plugin = require('../plugins/withIosLaunchHardening.js');
  const hardened = plugin.hardenAppDelegate(SDK58_APP_DELEGATE);
  assert.match(hardened, /import FirebaseCore/);
  assert.match(hardened, /FirebaseApp\.configure\(options: options\)/);
  assert.match(hardened, /FileManager\.default\.isReadableFile/);
  assert.match(hardened, /GoogleService-Info/);
  assert.match(hardened, /FirebaseOptions\(contentsOfFile:/);
  assert.doesNotMatch(hardened, /FirebaseApp\.configure\(\)/);
  const again = plugin.hardenAppDelegate(hardened);
  assert.equal(again.split('FirebaseApp.configure(options: options)').length - 1, 1);
});

test('launch hardening replaces an unguarded RNFB FirebaseApp.configure()', () => {
  const plugin = require('../plugins/withIosLaunchHardening.js');
  const stock = SDK58_APP_DELEGATE.replace(
    '    return super.application(application, didFinishLaunchingWithOptions: launchOptions)',
    '    FirebaseApp.configure()\n    return super.application(application, didFinishLaunchingWithOptions: launchOptions)',
  ).replace('internal import Expo', 'internal import Expo\nimport FirebaseCore');
  const hardened = plugin.hardenAppDelegate(stock);
  assert.match(hardened, /FirebaseApp\.configure\(options: options\)/);
  assert.doesNotMatch(hardened, /FirebaseApp\.configure\(\)/);
});

test('Podfile static flags cover Firebase and AdMob when ads are linked', () => {
  const plugin = require('../plugins/withIosLaunchHardening.js');
  const podfile = plugin.ensurePodfileStaticFlags('target \'Womentum\' do\nend\n', { admobEnabled: true });
  assert.match(podfile, /\$RNFirebaseAsStaticFramework = true/);
  assert.match(podfile, /\$RNGoogleMobileAdsAsStaticFramework = true/);
  const noAds = plugin.ensurePodfileStaticFlags('target \'Womentum\' do\nend\n', { admobEnabled: false });
  assert.match(noAds, /\$RNFirebaseAsStaticFramework = true/);
  assert.doesNotMatch(noAds, /RNGoogleMobileAdsAsStaticFramework/);
});

test('config never bakes a Google test AdMob App ID', () => {
  const admob = require('../admob.config.js');
  assert.equal(admob.isGoogleTestAdMobId('ca-app-pub-3940256099942544~1458002511'), true);
  assert.equal(admob.resolveAdMobAppId('ca-app-pub-3940256099942544~1458002511'), '');
  assert.equal(admob.resolveAdMobAppId(''), '');
  assert.equal(admob.iosAppId.includes('3940256099942544'), false);
  assert.equal(admob.androidAppId.includes('3940256099942544'), false);
  const files = ['admob.config.js', 'app.config.js', 'app.json', 'react-native.config.js'];
  for (const file of files) {
    assert.equal(read(file).includes('3940256099942544'), file === 'admob.config.js');
  }
  assert.match(read('admob.config.js'), /EXPO_PUBLIC_ADMOB_IOS_APP_ID/);
});

test('dynamic config omits the AdMob plugin until a production App ID is set', () => {
  const appConfig = require('../app.config.js');
  const base = JSON.parse(read('app.json')).expo;
  const resolved = appConfig({ config: base });
  const names = resolved.plugins.map((entry: unknown) => (Array.isArray(entry) ? entry[0] : entry));
  assert.equal(names.includes('react-native-google-mobile-ads'), false);
  assert.equal(names.includes('expo-tracking-transparency'), true);
  assert.equal(names[names.length - 1], './plugins/withIosLaunchHardening');
});

test('app.json lists the OneSignal NSE once and unused permission strings are gone', () => {
  const app = JSON.parse(read('app.json'));
  const extensions = app.expo.extra.eas.build.experimental.ios.appExtensions;
  assert.equal(extensions.length, 1);
  assert.equal(extensions[0].targetName, 'OneSignalNotificationServiceExtension');
  assert.equal(extensions[0].entitlements, undefined);
  const plist = app.expo.ios.infoPlist;
  for (const key of [
    'NSCameraUsageDescription',
    'NSMicrophoneUsageDescription',
    'NSPhotoLibraryUsageDescription',
    'NSPhotoLibraryAddUsageDescription',
    'NSLocationWhenInUseUsageDescription',
  ]) {
    assert.equal(plist[key], undefined);
  }
});

test('ATT tracking prompt is a single consistent string', () => {
  const plugin = require('../plugins/withIosLaunchHardening.js');
  const app = JSON.parse(read('app.json'));
  assert.equal(app.expo.ios.infoPlist.NSUserTrackingUsageDescription, plugin.ATT_USAGE);
  assert.match(read('app.config.js'), /userTrackingPermission: ATT_USAGE/);
  const stripped = plugin.stripUnusedInfoPlistKeys({
    NSCameraUsageDescription: 'camera',
    NSUserTrackingUsageDescription: 'old',
  });
  assert.equal(stripped.NSCameraUsageDescription, undefined);
  assert.equal(stripped.NSUserTrackingUsageDescription, plugin.ATT_USAGE);
});

test('duplicate OneSignal NSE entries collapse to one valid extension', () => {
  const plugin = require('../plugins/withIosLaunchHardening.js');
  const config = plugin.dedupeOneSignalExtensions({
    ios: { bundleIdentifier: 'com.samayvashsht.momentumwomen' },
    extra: {
      eas: {
        build: {
          experimental: {
            ios: {
              appExtensions: [
                { targetName: 'OneSignalNotificationServiceExtension', bundleIdentifier: 'com.samayvashsht.momentumwomen.OneSignalNotificationServiceExtension' },
                { targetName: 'OneSignalNotificationServiceExtension', bundleIdentifier: 'com.samayvashsht.momentumwomen.OneSignalNotificationServiceExtension' },
                {
                  targetName: 'OneSignalNotificationServiceExtension',
                  bundleIdentifier: 'com.samayvashsht.momentumwomen.OneSignalNotificationServiceExtension',
                  entitlements: { 'com.apple.security.application-groups': ['group.example'] },
                },
              ],
            },
          },
        },
      },
    },
  });
  const extensions = config.extra.eas.build.experimental.ios.appExtensions;
  assert.equal(extensions.length, 1);
  assert.equal(extensions[0].entitlements, undefined);
});
