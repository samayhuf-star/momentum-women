/** RevenueCat entitlement that unlocks the whole app. */
export const ENTITLEMENT = 'premium';

/** Package identifiers in the `default` offering, shown right after onboarding. No lifetime there. */
export const PACKAGE_IDS = ['weekly', 'monthly', 'annual'] as const;

/** Package in the `upgrade` offering, shown only to people who already pay (Profile > Change plan or get Lifetime). */
export const LIFETIME_PACKAGE_ID = 'lifetime';

export const PRIVACY_URL = 'https://samayhuf-star.github.io/app-legal/momentum-women/privacy.html';
export const TERMS_URL = 'https://samayhuf-star.github.io/app-legal/momentum-women/terms.html';
export const APPLE_EULA_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
