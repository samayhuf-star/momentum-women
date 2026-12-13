/**
 * Single source of truth for AdMob app IDs and ad unit IDs.
 *
 * Publisher: pub-1744216572388334
 *
 * !!! Every ID below is a GOOGLE TEST ID (// TEST). No real iOS ad units exist for
 * Womentum yet. Before release: create the iOS app + 5 units in AdMob, replace the
 * values here (or override units via Firebase Remote Config, see lib/ads/remoteConfig.ts)
 * and replace iosAppId (it is baked into Info.plist by the config plugin).
 *
 * https://developers.google.com/admob/ios/test-ads
 */

/** @type {const} */
const ADMOB = {
  publisherId: 'pub-1744216572388334',

  iosAppId: 'ca-app-pub-3940256099942544~1458002511', // TEST
  androidAppId: 'ca-app-pub-3940256099942544~3347511713', // TEST

  iosBannerUnitId: '', // TEST
  iosInterstitialUnitId: '', // TEST
  iosRewardedUnitId: '', // TEST
  iosNativeUnitId: '', // TEST
  iosAppOpenUnitId: '', // TEST

  androidBannerUnitId: '', // TEST
  androidInterstitialUnitId: '', // TEST
  androidRewardedUnitId: '', // TEST
  androidNativeUnitId: '', // TEST
  androidAppOpenUnitId: '', // TEST
};

module.exports = ADMOB;
