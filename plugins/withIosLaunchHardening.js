const fs = require('fs');
const path = require('path');
const {
  withAppDelegate,
  withPodfile,
  withInfoPlist,
  withDangerousMod,
} = require('@expo/config-plugins');

const NSE_TARGET = 'OneSignalNotificationServiceExtension';
const UNUSED_INFO_PLIST_KEYS = [
  'NSCameraUsageDescription',
  'NSMicrophoneUsageDescription',
  'NSPhotoLibraryUsageDescription',
  'NSPhotoLibraryAddUsageDescription',
  'NSLocationWhenInUseUsageDescription',
  'NSLocationAlwaysUsageDescription',
  'NSLocationAlwaysAndWhenInUseUsageDescription',
];

const ATT_USAGE =
  'Womentum uses this identifier to show you more relevant ads. You can decline and still use the app; ads may be less personalized.';

const FIREBASE_GUARD_MARKER = 'WomentumFirebaseLaunchGuard';

const FIREBASE_GUARD_BLOCK = `    // ${FIREBASE_GUARD_MARKER}: Expo SDK 58 starts React Native from SceneDelegate, so
    // stock RNFB insertion can skip Firebase. Configure only when the bundled plist is readable.
    if FirebaseApp.app() == nil {
      if let googleServicePath = Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist"),
         FileManager.default.isReadableFile(atPath: googleServicePath),
         let options = FirebaseOptions(contentsOfFile: googleServicePath) {
        FirebaseApp.configure(options: options)
      }
    }`;

const APP_DELEGATE_ANCHOR =
  /^([ \t]*)return\s+super\.application\(\s*application\s*,\s*didFinishLaunchingWithOptions:\s*launchOptions\s*\)/m;

function pluginName(entry) {
  return Array.isArray(entry) ? entry[0] : entry;
}

function isAdMobPluginEnabled(config) {
  return (config.plugins || []).some((entry) => pluginName(entry) === 'react-native-google-mobile-ads');
}

function ensureFirebaseCoreImport(contents) {
  if (/^[ \t]*import\s+FirebaseCore[ \t]*$/m.test(contents)) return contents;
  if (/^[ \t]*(?:internal\s+)?import\s+Expo[ \t]*$/m.test(contents)) {
    return contents.replace(/^([ \t]*(?:internal\s+)?import\s+Expo[ \t]*)$/m, '$1\nimport FirebaseCore');
  }
  return `import FirebaseCore\n${contents}`;
}

function stripUnguardedFirebaseConfigure(contents) {
  return contents
    .replace(/^[ \t]*FirebaseApp\.configure\(\)[ \t]*\r?\n/gm, '')
    .replace(
      /[ \t]*\/\/ @generated begin @react-native-firebase\/app-didFinishLaunchingWithOptions[\s\S]*?\/\/ @generated end @react-native-firebase\/app-didFinishLaunchingWithOptions\r?\n?/g,
      '',
    );
}

/**
 * Insert a guarded FirebaseApp.configure(options:) into the SDK 58 AppDelegate.
 * Safe to run more than once. Leaves launch succeeding when the plist is absent.
 */
function hardenAppDelegate(contents) {
  if (typeof contents !== 'string' || contents.length === 0) {
    throw new Error('withIosLaunchHardening: AppDelegate.swift is empty.');
  }
  let next = ensureFirebaseCoreImport(contents);
  if (next.includes(FIREBASE_GUARD_MARKER) && next.includes('FirebaseApp.configure(options:')) {
    return next;
  }
  next = stripUnguardedFirebaseConfigure(next);
  if (!APP_DELEGATE_ANCHOR.test(next)) {
    throw new Error(
      'withIosLaunchHardening: could not find the SDK 58 AppDelegate launch return to insert FirebaseApp.configure(options:).',
    );
  }
  return next.replace(
    APP_DELEGATE_ANCHOR,
    `${FIREBASE_GUARD_BLOCK}\n    return super.application(application, didFinishLaunchingWithOptions: launchOptions)`,
  );
}

function ensurePodfileStaticFlags(contents, { admobEnabled }) {
  let next = contents;
  // RNFirebase 27 resolves Firebase via SPM, which requires dynamic frameworks.
  // Forcing RNFB pods static ($RNFirebaseAsStaticFramework = true) left
  // _APMAnalyticsConfiguration undefined at link time, so it is no longer set.
  const flags = [];
  if (admobEnabled) flags.push('$RNGoogleMobileAdsAsStaticFramework = true');
  for (const flag of flags) {
    if (!next.includes(flag)) {
      next = `${flag}\n${next}`;
    }
  }
  return next;
}

function dedupeOneSignalExtensions(config) {
  const extensions = config.extra?.eas?.build?.experimental?.ios?.appExtensions;
  if (!Array.isArray(extensions)) return config;
  const kept = [];
  let sawNse = false;
  for (const entry of extensions) {
    if (entry?.targetName === NSE_TARGET) {
      if (sawNse) continue;
      sawNse = true;
      kept.push({
        targetName: NSE_TARGET,
        bundleIdentifier:
          entry.bundleIdentifier ||
          `${config.ios?.bundleIdentifier || 'com.samayvashsht.momentumwomen'}.${NSE_TARGET}`,
      });
      continue;
    }
    kept.push(entry);
  }
  config.extra = config.extra || {};
  config.extra.eas = config.extra.eas || {};
  config.extra.eas.build = config.extra.eas.build || {};
  config.extra.eas.build.experimental = config.extra.eas.build.experimental || {};
  config.extra.eas.build.experimental.ios = config.extra.eas.build.experimental.ios || {};
  config.extra.eas.build.experimental.ios.appExtensions = kept;
  return config;
}

function stripUnusedInfoPlistKeys(infoPlist) {
  for (const key of UNUSED_INFO_PLIST_KEYS) {
    delete infoPlist[key];
  }
  infoPlist.NSUserTrackingUsageDescription = ATT_USAGE;
  return infoPlist;
}

function googleServicePlistLooksReadable(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size <= 0) return false;
    fs.accessSync(filePath, fs.constants.R_OK);
    const src = fs.readFileSync(filePath, 'utf8');
    return src.includes('<plist') || src.includes('GOOGLE_APP_ID');
  } catch {
    return false;
  }
}

function withIosLaunchHardening(config) {
  config = dedupeOneSignalExtensions(config);

  config = withInfoPlist(config, (c) => {
    c.modResults = stripUnusedInfoPlistKeys(c.modResults);
    return c;
  });

  config = withAppDelegate(config, (c) => {
    if (c.modResults.language !== 'swift') {
      throw new Error('withIosLaunchHardening expects the Swift AppDelegate from Expo SDK 58.');
    }
    c.modResults.contents = hardenAppDelegate(c.modResults.contents);
    return c;
  });

  config = withPodfile(config, (c) => {
    c.modResults.contents = ensurePodfileStaticFlags(c.modResults.contents, {
      admobEnabled: isAdMobPluginEnabled(c) || isAdMobPluginEnabled(config),
    });
    return c;
  });

  // Record whether a readable GoogleService-Info.plist is present for native configure.
  // The Swift guard still no-ops at runtime if the bundled file is missing.
  config = withDangerousMod(config, [
    'ios',
    async (c) => {
      const bundled = path.join(c.modRequest.platformProjectRoot, c.modRequest.projectName || '', 'GoogleService-Info.plist');
      const rootCopy = path.join(c.modRequest.projectRoot, 'GoogleService-Info.plist');
      const readable = googleServicePlistLooksReadable(bundled) || googleServicePlistLooksReadable(rootCopy);
      if (!readable) {
        console.warn(
          '[withIosLaunchHardening] GoogleService-Info.plist is missing or unreadable; AppDelegate will skip FirebaseApp.configure(options:).',
        );
      }
      return c;
    },
  ]);

  return config;
}

module.exports = withIosLaunchHardening;
module.exports.ATT_USAGE = ATT_USAGE;
module.exports.FIREBASE_GUARD_MARKER = FIREBASE_GUARD_MARKER;
module.exports.UNUSED_INFO_PLIST_KEYS = UNUSED_INFO_PLIST_KEYS;
module.exports.hardenAppDelegate = hardenAppDelegate;
module.exports.ensurePodfileStaticFlags = ensurePodfileStaticFlags;
module.exports.dedupeOneSignalExtensions = dedupeOneSignalExtensions;
module.exports.stripUnusedInfoPlistKeys = stripUnusedInfoPlistKeys;
module.exports.googleServicePlistLooksReadable = googleServicePlistLooksReadable;
module.exports.isAdMobPluginEnabled = isAdMobPluginEnabled;
