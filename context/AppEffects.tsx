import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { usePro } from './ProContext';
import { ONBOARDING_DONE_KEY } from '../app/onboarding';
import { trackEvent } from '../lib/analytics';
import { bootAds } from '../lib/ads/boot';
import { setAdContext } from '../lib/ads/fullscreen';
import { maybeShowAppOpen, preloadAppOpen } from '../lib/ads/appOpen';
import { preloadInterstitial } from '../lib/ads/interstitial';
import { waitForAdsReady } from '../lib/ads/init';
import { markAdSessionCompleted } from '../lib/ads/session';
import { syncReminders } from '../lib/notifications';
import { initOneSignal } from '../lib/onesignal';
import { getLastDailyDay, markDailyShown } from '../lib/paywallPrefs';
import { localDay, shouldShowDailyPaywall } from '../lib/paywallTiming';

/** App-level side effects: push, reminders, ads lifecycle, daily-open paywall. Renders nothing. */
export default function AppEffects() {
  const router = useRouter();
  const { isPro, loading } = usePro();
  const onboarded = useRef(false);
  const startedFlow = useRef(false);

  useEffect(() => {
    void initOneSignal();
    void syncReminders();
    trackEvent('app_launch');
  }, []);

  // Keep the ad gate in sync with the subscription state (subscribers see no ads).
  useEffect(() => {
    if (loading) return;
    setAdContext({ entitled: isPro });
    if (isPro) return;
    preloadInterstitial(false);
    preloadAppOpen(false);
  }, [isPro, loading]);

  useEffect(() => {
    if (loading || startedFlow.current) return;
    startedFlow.current = true;
    (async () => {
      onboarded.current = (await AsyncStorage.getItem(ONBOARDING_DONE_KEY).catch(() => null)) === 'yes';
      if (!onboarded.current) return;
      const show = shouldShowDailyPaywall({
        isPro,
        onboarded: true,
        lastDailyDay: await getLastDailyDay(),
        today: localDay(),
      });
      if (show) {
        await markDailyShown();
        setTimeout(() => {
          try {
            router.push({ pathname: '/paywall', params: { from: 'daily_open' } });
          } catch {}
        }, 800);
      }
      await bootAds();
      // Cold-start app-open ad (the gate itself blocks first launch, paywall, caps, Pro).
      if (!isPro && (await waitForAdsReady())) void maybeShowAppOpen();
    })();
  }, [loading, isPro, router]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') void markAdSessionCompleted();
      if (state === 'active' && onboarded.current && !isPro) void maybeShowAppOpen();
    });
    return () => sub.remove();
  }, [isPro]);

  return null;
}
