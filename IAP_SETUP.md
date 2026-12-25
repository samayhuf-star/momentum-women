# In-App Purchase Setup

Purchases use Apple StoreKit 2 through `expo-iap`. Do not add RevenueCat or `react-native-purchases`.

## Product IDs (App Store Connect)
- `com.samayvashsht.momentumwomen.weekly` — $2.99/week, no trial
- `com.samayvashsht.momentumwomen.monthly` — $5.99/month, no trial
- `com.samayvashsht.momentumwomen.yearly` — $29.99/year, 7-day StoreKit introductory free trial for eligible new subscribers
- `com.samayvashsht.momentumwomen.lifetime` — $39.99 one-time non-consumable, no trial

## In the app
- `lib/purchases.ts` loads store prices, checks intro-offer eligibility, and restores purchases.
- The 7-day free trial is on the Annual (yearly) plan ONLY. The paywall shows "7 days free, then <store price>/year, cancel anytime" only on Annual, and only when the store reports an eligible trial (`lib/purchases.ts` ignores trial offers on weekly, monthly and lifetime). Weekly, monthly and lifetime never show trial text.
- `qa/MomentumWomen.storekit` mirrors App Store Connect: weekly $2.99 (no trial), monthly $5.99 (no trial), yearly $29.99 (7-day free intro), lifetime $39.99.
- Simulator testing uses `qa/MomentumWomen.storekit` (wired by `qa/sim-qa/prepare.sh`).
