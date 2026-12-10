import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { resolveOneSignalAppId } from './onesignalAppId';

// OneSignal push, the app's only push setup. The App ID is public. Prefer EXPO_PUBLIC_ONESIGNAL_APP_ID from
// the EAS build profile, then expo.extra.oneSignalAppId in app.json, so startup still initializes when the
// env var is unset. Consent first: the SDK is never initialized until the user opts in to reminders
// (onboarding reminders step or Profile). Safe no-op if the id is missing or PENDING, and in Expo Go,
// where the native module is missing.
type Mod = typeof import('react-native-onesignal');

function mod(): Mod | null {
  try {
    return require('react-native-onesignal') as Mod;
  } catch {
    return null;
  }
}

const CONSENT_KEY = '@momentum_push_consent';
let started = false;

function start(): boolean {
  if (started) return true;
  const extra = Constants.expoConfig?.extra as { oneSignalAppId?: string } | undefined;
  const appId = resolveOneSignalAppId(process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID, extra?.oneSignalAppId);
  if (!appId) return false;
  const m = mod();
  if (!m) return false;
  const { OneSignal } = m;
  try {
    if (__DEV__) OneSignal.Debug.setLogLevel(m.LogLevel.Verbose);
    OneSignal.setConsentRequired(true);
    OneSignal.initialize(appId);
    OneSignal.setConsentGiven(true);
    OneSignal.Notifications.requestPermission(true);
    started = true;
  } catch (e) {
    console.log('[momentum-onesignal] init failed', (e as { message?: string })?.message);
  }
  return started;
}

/** Called at launch: starts OneSignal only if the user already opted in. */
export async function initOneSignal(): Promise<void> {
  try {
    if ((await AsyncStorage.getItem(CONSENT_KEY)) === 'yes') start();
  } catch {}
}

/** Record the user's reminder choice; starts OneSignal (and the iOS prompt) only on yes. */
export async function setPushConsent(granted: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(CONSENT_KEY, granted ? 'yes' : 'no');
  } catch {}
  if (granted) {
    if (start()) {
      try {
        mod()?.OneSignal.User.pushSubscription.optIn();
      } catch {}
    }
    return;
  }
  if (started) {
    try {
      mod()?.OneSignal.User.pushSubscription.optOut();
    } catch {}
  }
}

/** Reminder settings as tags, so OneSignal can send the nudge at the chosen time. No-op without consent. */
export function setReminderTags(time: string | null, days: number | null): void {
  if (!started) return;
  try {
    mod()?.OneSignal.User.addTags({ reminder_time: time ?? 'off', training_days: days ? String(days) : '' });
  } catch {}
}
