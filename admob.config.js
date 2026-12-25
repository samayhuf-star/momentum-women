/**
 * Single source of truth for AdMob app IDs and ad unit IDs.
 *
 * Publisher: pub-1744216572388334
 *
 * Ads stay off unless Firebase Remote Config ads_enabled=true. Production
 * Info.plist must never contain a Google test App ID (publisher
 * 3940256099942544).
 *
 * iOS production IDs (Womentum iOS app in AdMob) are the defaults below, so
 * every production build ships the real App ID and ad units. They can be
 * overridden at build time with EXPO_PUBLIC_ADMOB_IOS_APP_ID; a missing,
 * malformed or Google test override falls back to the production default.
 * Android has no production IDs yet and stays off unless
 * EXPO_PUBLIC_ADMOB_ANDROID_APP_ID is supplied.
 *
 * Unit IDs here are the code defaults; Firebase Remote Config
 * (see lib/ads/remoteConfig.ts) can override them.
 *
 * https://developers.google.com/admob/ios/test-ads
 */

const GOOGLE_TEST_PUBLISHER = '3940256099942544';
const APP_ID_RE = /^ca-app-pub-\d{16}~\d{10}$/;

/** Womentum iOS production AdMob App ID (pub-1744216572388334). */
const IOS_PRODUCTION_APP_ID = 'ca-app-pub-1744216572388334~3360991937';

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

  iosAppId:
    resolveAdMobAppId(process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID) || IOS_PRODUCTION_APP_ID,
  androidAppId: resolveAdMobAppId(process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID),

  iosBannerUnitId: 'ca-app-pub-1744216572388334/4075307803',
  iosInterstitialUnitId: 'ca-app-pub-1744216572388334/9908062294',
  iosRewardedUnitId: 'ca-app-pub-1744216572388334/9796381653',
  iosNativeUnitId: 'ca-app-pub-1744216572388334/8421746925',
  iosAppOpenUnitId: 'ca-app-pub-1744216572388334/2140932116',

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
