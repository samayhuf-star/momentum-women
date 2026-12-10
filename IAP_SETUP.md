# In-App Purchase Setup

Purchases go through RevenueCat (`react-native-purchases` and `react-native-purchases-ui`). No direct StoreKit code.

## Plans
See `PRICING.md`. Entitlement `premium`.

| Offering | Packages | Shown |
|----------|----------|-------|
| `default` | `weekly`, `monthly`, `annual` | Right after onboarding, and whenever a locked feature is tapped |
| `upgrade` | `lifetime` (may also list the subscriptions) | Only to people who already pay: Profile > Change plan or get Lifetime |

Both offerings need a RevenueCat paywall attached in the RevenueCat dashboard.

## In the app
- `lib/purchases.ts` configures RevenueCat from `EXPO_PUBLIC_RC_IOS_KEY`, listens for customer-info changes, loads offerings, restores and opens Customer Center.
- `app/paywall.tsx` shows RevenueCat's own paywall for the `default` offering, or `upgrade` when opened with `?offering=upgrade` by a paying user. The small close button appears after 3 seconds; the renewal disclosure sits under the paywall (`lib/paywallCopy.ts`).
- Closing the paywall leaves the app in limited free mode (`lib/access.ts`): every welcome workout and the Strength basics programme stay open; Pro sessions open the paywall from Today, the workout intro and the move list.
- Profile: Change plan or get Lifetime (payers only), Manage subscription (Customer Center), Restore purchases.
- Push: OneSignal through `lib/onesignal.ts` only. App ID from `EXPO_PUBLIC_ONESIGNAL_APP_ID` (eas.json), falling back to `expo.extra.oneSignalAppId`. The SDK starts only after the user picks a reminder time (consent before init).
- Expo Go and key-less dev runs stay open so screens can be checked. Purchases cannot be tested in Expo Go. Use a development or TestFlight build with a sandbox Apple ID.
