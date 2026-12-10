import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { PurchasesOffering } from 'react-native-purchases';
import { usePlan } from '../context/PlanContext';
import { usePro } from '../context/ProContext';
import { CLOSE_DELAY_MS, OFFERING_UPGRADE, offeringFor, renewalDisclosure } from '../lib/paywallCopy';
import { color, font } from '../lib/theme';

type Ui = typeof import('react-native-purchases-ui').default;
type Store = typeof import('../lib/purchases');

/** RevenueCat's native paywall is missing in Expo Go; load it lazily. */
function loadUi(): Ui | null {
  try {
    return (require('react-native-purchases-ui') as { default: Ui }).default;
  } catch {
    return null;
  }
}
function loadStore(): Store | null {
  try {
    return require('../lib/purchases') as Store;
  } catch {
    return null;
  }
}

/**
 * The paywall is RevenueCat's own, designed in the RevenueCat dashboard.
 * - After onboarding (and from any locked feature) it shows the `default` offering: weekly, monthly, annual.
 * - From Profile, people who already pay get the `upgrade` offering, which adds Lifetime.
 * Price, trial, Terms, Privacy and Restore come from that paywall. The small close button appears after 3 seconds;
 * closing leaves the app in limited free mode.
 */
export default function Paywall() {
  const router = useRouter();
  const plan = usePlan();
  const { isPro, refresh } = usePro();
  const { offering: requested } = useLocalSearchParams<{ offering?: string }>();
  const offeringId = offeringFor(requested, isPro);
  const upgrade = offeringId === OFFERING_UPGRADE;
  const Ui = loadUi();

  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [ready, setReady] = useState(false);
  const [showClose, setShowClose] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowClose(true), CLOSE_DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let alive = true;
    setReady(false);
    (async () => {
      const found = (await loadStore()?.getOffering(offeringId)) ?? null;
      if (!alive) return;
      setOffering(found);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [offeringId]);

  const leave = async (purchased: boolean) => {
    await refresh();
    const wasOnboarding = !plan.onboarded;
    if (wasOnboarding) await plan.finishOnboarding();
    if (purchased && wasOnboarding) router.replace('/started');
    else if (router.canGoBack() && !wasOnboarding) router.back();
    else router.replace('/(tabs)');
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: color.bg }} testID="paywall">
      <View style={{ flex: 1 }}>
        {Ui ? (
          ready ? (
            <Ui.Paywall
              style={{ flex: 1 }}
              options={{ offering, displayCloseButton: false }}
              onPurchaseCompleted={() => leave(true)}
              onRestoreCompleted={() => leave(true)}
              onDismiss={() => leave(false)}
            />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator color={color.accent} />
            </View>
          )
        ) : (
          <View style={{ flex: 1, padding: 24, gap: 16, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.body, fontSize: 15, color: color.muted, textAlign: 'center' }}>
              Plans open in the full app build. Expo Go cannot show them.
            </Text>
          </View>
        )}
        {showClose ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={() => leave(false)} testID="paywall-close" style={{ position: 'absolute', top: 10, right: 14, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 14, lineHeight: 16, fontWeight: '600', color: '#FFFFFF' }}>✕</Text>
          </Pressable>
        ) : null}
      </View>
      <Text testID="paywall-disclosure" style={{ fontFamily: font.body, fontSize: 11, lineHeight: 15, color: color.muted, textAlign: 'center', paddingHorizontal: 20, paddingTop: 6, paddingBottom: 4 }}>
        {renewalDisclosure({ hasTrial: !upgrade, showsLifetime: upgrade })}
      </Text>
    </SafeAreaView>
  );
}
