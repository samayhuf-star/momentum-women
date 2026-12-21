/**
 * Single source of truth for AdMob app IDs and ad unit IDs.
 *
 * Publisher: pub-1744216572388334
 *
 * Ads stay off unless Firebase Remote Config ads_enabled=true. Production
 * Info.plist must never contain a Google test App ID (publisher
 * 3940256099942544). Native AdMob is included only when a real App ID is
 * supplied at build time:
 *
 *   EXPO_PUBLIC_ADMOB_IOS_APP_ID=ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY
 *   EXPO_PUBLIC_ADMOB_ANDROID_APP_ID=ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY
 *
 * Unit IDs stay empty here and are overridden via Remote Config
 * (see lib/ads/remoteConfig.ts) after a real AdMob app exists.
 *
 * https://developers.google.com/admob/ios/test-ads
 */

const GOOGLE_TEST_PUBLISHER = '3940256099942544';
const APP_ID_RE = /^ca-app-pub-\d{16}~\d{10}$/;

function isGoogleTestAdMobId(id) {
  return typeof id === 'string' && id.includes(GOOGLE_TEST_PUBLISHER);
}

/** Return a production AdMob App ID, or '' when missing / test / malformed. */
function resolveAdMobAppId(value) {
  const id = String(value || '').trim();
  if (!id || isGoogleTestAdMobId(id) || !APP_ID_RE.test(id)) return '';
  return id;
}

/** @type {const} */
const ADMOB = {
  publisherId: 'pub-1744216572388334',

  iosAppId: resolveAdMobAppId(process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID),
  androidAppId: resolveAdMobAppId(process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID),

  iosBannerUnitId: '',
  iosInterstitialUnitId: '',
  iosRewardedUnitId: '',
  iosNativeUnitId: '',
  iosAppOpenUnitId: '',

  androidBannerUnitId: '',
  androidInterstitialUnitId: '',
  androidRewardedUnitId: '',
  androidNativeUnitId: '',
  androidAppOpenUnitId: '',
};

module.exports = ADMOB;
module.exports.GOOGLE_TEST_PUBLISHER = GOOGLE_TEST_PUBLISHER;
module.exports.isGoogleTestAdMobId = isGoogleTestAdMobId;
module.exports.resolveAdMobAppId = resolveAdMobAppId;
