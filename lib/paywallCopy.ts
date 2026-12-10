/** Offerings in RevenueCat: `default` is shown after onboarding, `upgrade` (with Lifetime) only to payers. */
export const OFFERING_DEFAULT = 'default';
export const OFFERING_UPGRADE = 'upgrade';

/** Lifetime is offered only to people who already pay; everyone else gets the default offering. */
export function offeringFor(requested: string | null | undefined, isPro: boolean): string {
  return requested === OFFERING_UPGRADE && isPro ? OFFERING_UPGRADE : OFFERING_DEFAULT;
}

/** Seconds before the paywall's small close button appears. */
export const CLOSE_DELAY_MS = 3000;

/** Renewal text shown under the paywall. Trial and Lifetime lines appear only when they apply. */
export function renewalDisclosure(
  { hasTrial, showsLifetime }: { hasTrial: boolean; showsLifetime: boolean },
  store: 'Apple ID' | 'Google Play' = 'Apple ID',
): string {
  return [
    hasTrial
      ? 'After the free trial, the subscription starts automatically unless you cancel at least 24 hours before the trial ends.'
      : '',
    `Payment is charged to your ${store} account. Womentum Pro subscriptions renew automatically at the same price each period unless cancelled at least 24 hours before the period ends.`,
    showsLifetime ? 'Lifetime is a one-time purchase and does not renew.' : '',
    `Manage or cancel anytime in your ${store} subscription settings.`,
  ]
    .filter(Boolean)
    .join(' ');
}
