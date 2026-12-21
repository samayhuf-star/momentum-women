import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { resolveOneSignalAppId } from './onesignalAppId';

// OneSignal push. The App ID is public. Prefer EXPO_PUBLIC_ONESIGNAL_APP_ID from
// the EAS build profile, then expo.extra.oneSignalAppId in app.json, so startup
// still initializes when the env var is unset. Consent first: the SDK is never
// initialized until the user opts in to reminders (onboarding reminders step).
// Safe no-op if the id is missing or PENDING. Native module is lazy-loaded so a
// missing OneSignal binary cannot crash JS startup.
const CONSENT_KEY = '@momentum_push_consent';
let started = false;

async function start(): Promise<void> {
  if (started) return;
  const extra = Constants.expoConfig?.extra as { oneSignalAppId?: string } | undefined;
  const appId = resolveOneSignalAppId(process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID, extra?.oneSignalAppId);
  if (!appId) return;
  try {
    const { OneSignal } = await import('react-native-onesignal');
    OneSignal.setConsentRequired(true);
    OneSignal.initialize(appId);
    OneSignal.setConsentGiven(true);
    OneSignal.Notifications.requestPermission(true);
    started = true;
  } catch (e) {
    console.log('[momentum-onesignal] init failed', (e as { message?: string })?.message);
  }
}

/** Called at launch: starts OneSignal only if the user already opted in. */
export async function initOneSignal(): Promise<void> {
  try {
    if ((await AsyncStorage.getItem(CONSENT_KEY)) === 'yes') await start();
  } catch {}
}

/** Record the user's reminder choice; starts OneSignal (and the iOS prompt) only on yes. */
export async function setPushConsent(granted: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(CONSENT_KEY, granted ? 'yes' : 'no');
  } catch {}
  if (granted) await start();
}
