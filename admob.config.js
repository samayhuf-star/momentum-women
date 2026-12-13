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

  iosBannerUnitId: 'ca-app-pub-3940256099942544/2435281174', // TEST
  iosInterstitialUnitId: 'ca-app-pub-3940256099942544/4411468910', // TEST
  iosRewardedUnitId: 'ca-app-pub-3940256099942544/1712485313', // TEST
  iosNativeUnitId: 'ca-app-pub-3940256099942544/3986624511', // TEST
  iosAppOpenUnitId: 'ca-app-pub-3940256099942544/5575463023', // TEST

  androidBannerUnitId: 'ca-app-pub-3940256099942544/9214589741', // TEST
  androidInterstitialUnitId: 'ca-app-pub-3940256099942544/1033173712', // TEST
  androidRewardedUnitId: 'ca-app-pub-3940256099942544/5224354917', // TEST
  androidNativeUnitId: 'ca-app-pub-3940256099942544/2247696110', // TEST
  androidAppOpenUnitId: 'ca-app-pub-3940256099942544/9257395921', // TEST
};

module.exports = ADMOB;
