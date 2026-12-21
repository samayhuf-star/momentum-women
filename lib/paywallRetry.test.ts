import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { shouldShowPaywallRetry } from './paywallRetry.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('Retry is hidden while StoreKit plans are loading', () => {
  assert.equal(shouldShowPaywallRetry({ loading: true, error: 'Plans unavailable right now. Please try again shortly.', planCount: 0 }), false);
});

test('Retry is shown when StoreKit plans fail to load', () => {
  assert.equal(shouldShowPaywallRetry({ loading: false, error: 'Plans unavailable right now. Please try again shortly.', planCount: 0 }), true);
  assert.equal(shouldShowPaywallRetry({ loading: false, error: null, planCount: 0 }), true);
});

test('Retry is hidden when live StoreKit plans loaded', () => {
  assert.equal(shouldShowPaywallRetry({ loading: false, error: null, planCount: 4 }), false);
});

test('paywall keeps live StoreKit pricing and a visible Retry button', () => {
  const src = readFileSync(join(root, 'app/paywall.tsx'), 'utf8');
  assert.match(src, /testID="retry-plans"/);
  assert.match(src, /shouldShowPaywallRetry/);
  assert.match(src, /void reload\(\)/);
  assert.match(src, /planLine\(plan\)/);
  assert.doesNotMatch(src, /\$2\.99|\$5\.99|\$29\.99|\$39\.99/);
  const purchases = readFileSync(join(root, 'lib/purchases.ts'), 'utf8');
  assert.match(purchases, /displayPrice/);
  assert.doesNotMatch(purchases, /\$2\.99|\$5\.99|\$29\.99|\$39\.99/);
});
