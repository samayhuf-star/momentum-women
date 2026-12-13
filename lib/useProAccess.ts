import { Alert } from 'react-native';
import type { useRouter } from 'expo-router';

type Router = ReturnType<typeof useRouter>;
import { usePro } from '../context/ProContext';
import { trackEvent } from './analytics';
import { grantRewardUnlock, useRewardUnlock } from './ads/rewardUnlock';
import { rewardedOfferAvailable, showRewardedAd } from './ads/rewarded';

/** Named Pro feature a free user can unlock for 24h by watching one opt-in rewarded ad. */
export const REWARD_FEATURE_NAME = 'Pro training plans (Full Body and Upper Body)';

/**
 * Access to Pro training plans: subscribers, or free users inside a 24h rewarded unlock.
 * `gate()` returns true when the caller may proceed; otherwise it offers the paywall or
 * the opt-in rewarded ad.
 */
export function useProAccess() {
  const { isPro } = usePro();
  const rewardUnlocked = useRewardUnlock('pro_plans');
  const hasAccess = isPro || rewardUnlocked;

  const gate = (router: Router, onGranted?: () => void): boolean => {
    if (hasAccess) return true;
    const buttons = [
      { text: 'See Pro plans', onPress: () => router.push({ pathname: '/paywall', params: { from: 'pro_feature' } }) },
      ...(rewardedOfferAvailable(isPro)
        ? [{
            text: 'Watch an ad (24h)',
            onPress: async () => {
              trackEvent('ad_reward_offer_accepted');
              if ((await showRewardedAd(isPro)) === 'earned') {
                await grantRewardUnlock('pro_plans');
                onGranted?.();
              }
            },
          }]
        : []),
      { text: 'Not now', style: 'cancel' as const },
    ];
    Alert.alert(
      'Pro feature',
      `Unlock ${REWARD_FEATURE_NAME} with Womentum Pro${rewardedOfferAvailable(isPro) ? ', or watch one short ad to unlock them for 24 hours' : ''}.`,
      buttons,
    );
    return false;
  };

  return { isPro, hasAccess, gate };
}
