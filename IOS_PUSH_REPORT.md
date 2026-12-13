# iOS push report: Womentum (com.samayvashsht.momentumwomen, ASC 6834676214)

Branch `ios-push/spec-1213` (from origin/main). Nothing pushed, no EAS build/submit run, `owner` and `extra.eas.projectId` untouched.

## PR merges
- **PR #9 `fix/review-ready-2026-12-06`: merged** (fast-forward). Its `eas.json` changes (`appVersionSource: remote`, production `autoIncrement`) were then reverted to match the spec.
- **PR #10 `design/ladder-dark-merge`: NOT merged.** Conflicts in 5 files (`app/(tabs)/index.tsx`, `profile.tsx`, `paywall.tsx`, deleted `onboarding.tsx`, `lib/introOffer.ts`), a 401-file diff, and it re-introduces RevenueCat (and removes expo-iap). It conflicts with spec item 1, so I left it for a separate decision.

## What changed
1. **RevenueCat removed**: `react-native-purchases` uninstalled; `lib/purchases.ts` rewritten on native StoreKit 2 (`expo-iap`), same public API. Pro = active weekly/monthly/yearly subscription or owned lifetime. Restore Purchases is on the paywall and in Profile. Paywall shows all 4 plans, with a close X visible from the first frame. Paywall placements: post-onboarding, daily first open (once per local day), every 3rd completed workout, Pro-gated plan/Today, Settings/Profile.
2. **Onboarding**: already 10 screens (welcome, name, 5 questions, focus areas, reminders primer, paywall). Kept. Added Firebase step events and `onboarding_complete`.
3. **OneSignal**: `react-native-onesignal` + `onesignal-expo-plugin` kept. **App ID `0fb21ec1-ad29-4729-a7e7-497250ef2aef` already existed** (`app.json extra.oneSignalAppId`, `eas.json` env), so nothing is placeholder. Added an NSE entry under `extra.eas.build.experimental.ios.appExtensions`. **App Group: none — deliberately stripped.** The Apple bundle IDs have no App Group assigned, so any target carrying `com.apple.security.application-groups` fails signing. `plugins/withNoAppGroups.js` (listed first in `app.json` plugins, because Expo mods run in reverse registration order and it must run after onesignal's) removes the key from the main entitlements and from the NSE entitlements file; the `entitlements` block was also removed from the NSE `appExtensions` entry. Push delivery still works; only OneSignal badge counts and confirmed delivery degrade. Three daily local notifications (8:00, 13:00, 19:30) via `expo-notifications`; opt-out switch in Profile; permission is requested at the onboarding reminders step.
4. **Firebase**: `@react-native-firebase/app`, `analytics`, `remote-config`; `expo-build-properties` `ios.useFrameworks: "static"`; `ios.googleServicesFile: ./GoogleService-Info.plist`, which is now gitignored (also `google-services.json`). Events: `onboarding_step`, `onboarding_complete`, `paywall_view`, `paywall_dismissed`, `purchase_started`, `purchase`, `purchase_restored`, `workout_complete`, `ad_*`.
5. **AdMob** (`react-native-google-mobile-ads`): banner (tabs, bottom), interstitial (after workout, at a natural break), rewarded (opt-in, unlocks "Pro training plans" for 24h), native (Progress tab, labelled "Ad"), app-open (cold start and foreground). ATT (`expo-tracking-transparency`) and UMP (`AdsConsent`) run before the first ad request, and only after onboarding and the post-onboarding paywall. Config plugin carries the SKAdNetworkItems from Google's list (`app.config.js`). Subscribers see no ads.
   - **TEST IDs only**: all ids in `admob.config.js` are Google test ids marked `// TEST` (iOS app id `ca-app-pub-3940256099942544~1458002511`). Publisher `pub-1744216572388334` has no real iOS units for this app yet. Replace them (or override via Remote Config) before release.
6. **Ad caps** (`lib/adGate.ts`): 1 full-screen ad per 3 min, 3 per session, none in onboarding or within 60s after a paywall closes, no app-open on first launch, no interstitial in first session, rewarded opt-in only. Units and caps are overridable via Remote Config keys `admob_*` (defaults in code).
7. **Config**: `version "1.0"`, `ios.buildNumber "6"`, `eas.json` `appVersionSource: local`, no `autoIncrement`. Bundle id unchanged. The Expo SDK stays at 58.
8. Added unit tests: `lib/adGate.test.ts` (caps), `paywallTiming.test.ts`, `reminderPlan.test.ts`.

## Product IDs (existing in code and IAP_SETUP.md)
`com.samayvashsht.momentumwomen.weekly` ($2.99), `.monthly` ($5.99), `.yearly` ($29.99, 7-day StoreKit intro offer), `.lifetime` ($39.99, non-consumable). The weekly ID is in code, but IAP_SETUP.md did not list it before; I added it there. Confirm it exists in ASC.

## Verification
- `npm install`: ok.
- `npx tsc --noEmit`: passes.
- Tests: 33/33 pass. Node here is v20, which lacks `--experimental-strip-types`, so I ran them with `npx tsx --test lib/*.test.ts`. The `npm test` script itself needs Node >= 22.6 (as before).
- `npx expo config --type public`: ok.
- `npx expo-doctor`: reports the pre-existing SDK 58 patch/minor mismatches (expo, expo-router, react-native-screens, expo-splash-screen, expo-status-bar, react-native), which I left alone per the brief, and the Node 20 warning. Native build and simulator not run.

## Remaining gaps / decisions
- Lifetime's optional app-side 7-day trial is **not** implemented (lifetime is bought straight away).
- Real iOS AdMob app/units to create; the banner sits under the tab bar (extra bottom padding on notched devices).
- Firebase Remote Config values must be published in the console to override ads.
- `credits.tsx` still reads "published by Samay Vashsht, 2026" (not changed to Krosz Inc, since it is a seller-identity statement); `app.json` has no valid `copyright` field.
- PR #10 (dark redesign) unmerged; see above.
- Confirm `GoogleService-Info.plist` bundle id matches `com.samayvashsht.momentumwomen` and supply it to EAS as a file env var (it is gitignored).
