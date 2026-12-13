import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localDay, shouldShowAfterKeyActions, shouldShowDailyPaywall } from './paywallTiming.ts';

test('daily paywall: once per day, free + onboarded only', () => {
  const base = { isPro: false, onboarded: true, lastDailyDay: '2026-12-12', today: '2026-12-13' };
  assert.equal(shouldShowDailyPaywall(base), true);
  assert.equal(shouldShowDailyPaywall({ ...base, lastDailyDay: '2026-12-13' }), false);
  assert.equal(shouldShowDailyPaywall({ ...base, isPro: true }), false);
  assert.equal(shouldShowDailyPaywall({ ...base, onboarded: false }), false);
});

test('key actions: every 3rd, never for Pro', () => {
  assert.equal(shouldShowAfterKeyActions({ isPro: false, actionCount: 2 }), false);
  assert.equal(shouldShowAfterKeyActions({ isPro: false, actionCount: 3 }), true);
  assert.equal(shouldShowAfterKeyActions({ isPro: false, actionCount: 6 }), true);
  assert.equal(shouldShowAfterKeyActions({ isPro: true, actionCount: 3 }), false);
});

test('localDay formats local date', () => {
  assert.equal(localDay(new Date(2026, 0, 5)), '2026-01-05');
});
