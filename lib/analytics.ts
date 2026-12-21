import { Platform } from 'react-native';

// Firebase Analytics (best-effort: no-ops on web / when the native module is absent).
export type PaywallPlacement =
  | 'post_onboarding'
  | 'daily_open'
  | 'key_actions'
  | 'pro_feature'
  | 'settings'
  | 'unknown';

type Params = Record<string, string | number | boolean | null | undefined>;

async function log(name: string, params?: Params): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const mod = await import('@react-native-firebase/analytics');
    const clean: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(params ?? {})) {
      if (v === undefined || v === null) continue;
      clean[k] = typeof v === 'boolean' ? (v ? 1 : 0) : v;
    }
    mod.logEvent(mod.getAnalytics(), name, Object.keys(clean).length ? clean : undefined);
  } catch {
    /* best-effort */
  }
}

export const trackEvent = (name: string, params?: Params) => void log(name, params);
export const trackOnboardingStep = (n: number) => void log('onboarding_step', { step: n });
export const trackOnboardingComplete = () => void log('onboarding_complete');
export const trackPaywallView = (placement: PaywallPlacement) => void log('paywall_view', { placement });
export const trackPaywallDismissed = (placement: PaywallPlacement) => void log('paywall_dismissed', { placement });
export const trackPurchaseStarted = (product_id: string) => void log('purchase_started', { product_id });
export const trackPurchaseCompleted = (product_id: string) => void log('purchase', { product_id });
export const trackPurchaseRestored = () => void log('purchase_restored');
export const trackAdImpressionBanner = () => void log('ad_impression_banner');
export const trackAdShownInterstitial = () => void log('ad_shown_interstitial');
export const trackAdEvent = (name: string) => void log(name);
