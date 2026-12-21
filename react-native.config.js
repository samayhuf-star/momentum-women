const admob = require('./admob.config.js');

const iosAppId = admob.resolveAdMobAppId(admob.iosAppId);
const androidAppId = admob.resolveAdMobAppId(admob.androidAppId);

/**
 * Keep the Google Mobile Ads native SDK out of the binary unless a production
 * App ID is present. Linking the SDK without GADApplicationIdentifier crashes
 * iOS at launch, and a Google test App ID must never ship to App Store Connect.
 */
module.exports = {
  dependencies: {
    'react-native-google-mobile-ads': {
      platforms: {
        ios: iosAppId ? undefined : null,
        android: androidAppId ? undefined : null,
      },
    },
  },
};
