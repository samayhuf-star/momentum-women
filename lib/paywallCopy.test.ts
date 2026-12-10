import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLOSE_DELAY_MS, OFFERING_DEFAULT, OFFERING_UPGRADE, offeringFor, renewalDisclosure } from './paywallCopy.ts';

test('lifetime (upgrade offering) is only for people who already pay', () => {
  assert.equal(offeringFor(undefined, false), OFFERING_DEFAULT);
  assert.equal(offeringFor(undefined, true), OFFERING_DEFAULT);
  assert.equal(offeringFor(OFFERING_UPGRADE, false), OFFERING_DEFAULT);
  assert.equal(offeringFor(OFFERING_UPGRADE, true), OFFERING_UPGRADE);
  assert.equal(offeringFor('something-else', true), OFFERING_DEFAULT);
});

test('the close button waits about 3 seconds', () => {
  assert.ok(CLOSE_DELAY_MS >= 2500 && CLOSE_DELAY_MS <= 4000);
});

test('disclosure mentions the trial and lifetime only when they apply', () => {
  const first = renewalDisclosure({ hasTrial: true, showsLifetime: false });
  assert.match(first, /free trial/);
  assert.doesNotMatch(first, /Lifetime/);
  assert.match(first, /Womentum Pro subscriptions renew automatically/);
  assert.match(first, /Apple ID/);
  const upgrade = renewalDisclosure({ hasTrial: false, showsLifetime: true });
  assert.doesNotMatch(upgrade, /free trial/);
  assert.match(upgrade, /Lifetime is a one-time purchase/);
  assert.match(renewalDisclosure({ hasTrial: false, showsLifetime: false }, 'Google Play'), /Google Play/);
});
