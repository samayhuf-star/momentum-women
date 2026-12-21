import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_AD_CAPS,
  canOfferRewarded,
  canShowAppOpen,
  canShowFullscreenAd,
  canShowInterstitial,
  isRewardUnlockActive,
  shouldShowAds,
} from './adGate.ts';

const NOW = 10_000_000;
const base = {
  entitled: false,
  onboarding: false,
  paywallVisible: false,
  lastPaywallClosedAt: null as number | null,
  lastFullscreenAt: null as number | null,
  shownThisSession: 0,
  now: NOW,
};

test('defaults match the spec: 1 per 3 min, 3 per session, 60s paywall quiet, 24h reward', () => {
  assert.equal(DEFAULT_AD_CAPS.fullscreenMinIntervalMs, 180_000);
  assert.equal(DEFAULT_AD_CAPS.fullscreenMaxPerSession, 3);
  assert.equal(DEFAULT_AD_CAPS.postPaywallQuietMs, 60_000);
  assert.equal(DEFAULT_AD_CAPS.rewardUnlockMs, 24 * 3600_000);
});

test('subscribers never see ads', () => {
  assert.equal(shouldShowAds(true), false);
  assert.equal(canShowFullscreenAd({ ...base, entitled: true }), false);
  assert.equal(canOfferRewarded({ entitled: true, onboarding: false, paywallVisible: false }), false);
});

test('free user in main app may see a full-screen ad', () => {
  assert.equal(canShowFullscreenAd(base), true);
});

test('blocked during onboarding and while the paywall is visible', () => {
  assert.equal(canShowFullscreenAd({ ...base, onboarding: true }), false);
  assert.equal(canShowFullscreenAd({ ...base, paywallVisible: true }), false);
});

test('blocked within 60s after paywall closes, allowed after', () => {
  assert.equal(canShowFullscreenAd({ ...base, lastPaywallClosedAt: NOW - 59_999 }), false);
  assert.equal(canShowFullscreenAd({ ...base, lastPaywallClosedAt: NOW - 60_000 }), true);
});

test('max 1 full-screen ad per 3 minutes', () => {
  assert.equal(canShowFullscreenAd({ ...base, shownThisSession: 1, lastFullscreenAt: NOW - 179_999 }), false);
  assert.equal(canShowFullscreenAd({ ...base, shownThisSession: 1, lastFullscreenAt: NOW - 180_000 }), true);
});

test('max 3 full-screen ads per session', () => {
  assert.equal(canShowFullscreenAd({ ...base, shownThisSession: 2, lastFullscreenAt: NOW - 999_999 }), true);
  assert.equal(canShowFullscreenAd({ ...base, shownThisSession: 3, lastFullscreenAt: NOW - 999_999 }), false);
});

test('remote caps override the defaults', () => {
  const caps = { fullscreenMaxPerSession: 1, fullscreenMinIntervalMs: 1000 };
  assert.equal(canShowFullscreenAd({ ...base, shownThisSession: 1, caps }), false);
  assert.equal(canShowFullscreenAd({ ...base, shownThisSession: 0, lastFullscreenAt: NOW - 1000, caps }), true);
});

test('interstitial: never in the first session', () => {
  assert.equal(canShowInterstitial({ entitled: false, isFirstSession: true, lastInterstitialAt: null, now: NOW }), false);
  assert.equal(canShowInterstitial({ entitled: false, isFirstSession: false, lastInterstitialAt: null, now: NOW }), true);
});

test('app-open: no first launch, shares the cap', () => {
  assert.equal(canShowAppOpen({ ...base, isFirstLaunch: true }), false);
  assert.equal(canShowAppOpen({ ...base, isFirstLaunch: false }), true);
  assert.equal(canShowAppOpen({ ...base, isFirstLaunch: false, shownThisSession: 3 }), false);
  assert.equal(canShowAppOpen({ ...base, isFirstLaunch: false, lastFullscreenAt: NOW - 1000 }), false);
});

test('rewarded is opt-in only outside onboarding/paywall; unlock lasts until expiry', () => {
  assert.equal(canOfferRewarded({ entitled: false, onboarding: false, paywallVisible: false }), true);
  assert.equal(canOfferRewarded({ entitled: false, onboarding: true, paywallVisible: false }), false);
  assert.equal(canOfferRewarded({ entitled: false, onboarding: false, paywallVisible: true }), false);
  assert.equal(isRewardUnlockActive(NOW + 1, NOW), true);
  assert.equal(isRewardUnlockActive(NOW, NOW), false);
  assert.equal(isRewardUnlockActive(null, NOW), false);
});
