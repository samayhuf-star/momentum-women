import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { planReminders } from './reminderPlan';

// Local daily reminders (2-3 / day). Opt-out lives in Profile; default ON only after the
// onboarding reminders step grants permission.
const ENABLED_KEY = '@womentum_reminders_enabled';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export async function remindersEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(ENABLED_KEY).catch(() => null)) === 'yes';
}

/** Cancel everything and (re)schedule per the stored preference. Safe to call at every launch. */
export async function syncReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!(await remindersEnabled())) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    for (const s of planReminders(true)) {
      await Notifications.scheduleNotificationAsync({
        identifier: `womentum-${s.id}`,
        content: { title: s.title, body: s.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: s.hour, minute: s.minute },
      });
    }
  } catch (e) {
    console.log('[womentum-notifications] sync failed', (e as { message?: string })?.message);
  }
}

/** Turn reminders on (asks for permission if needed) or off. Returns the resulting state. */
export async function setRemindersEnabled(on: boolean): Promise<boolean> {
  let result = on;
  if (on && Platform.OS !== 'web') {
    try {
      const perm = await Notifications.requestPermissionsAsync();
      result = perm.granted;
    } catch {
      result = false;
    }
  }
  await AsyncStorage.setItem(ENABLED_KEY, result ? 'yes' : 'no').catch(() => {});
  await syncReminders();
  return result;
}
