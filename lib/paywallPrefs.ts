import AsyncStorage from '@react-native-async-storage/async-storage';
import { localDay } from './paywallTiming';

const DAILY_KEY = '@womentum_paywall_daily_day';
const ACTIONS_KEY = '@womentum_key_actions';

export const getLastDailyDay = async () => (await AsyncStorage.getItem(DAILY_KEY).catch(() => null)) ?? null;
export const markDailyShown = () => AsyncStorage.setItem(DAILY_KEY, localDay()).catch(() => {});

/** Count one key action (completed workout) and return the new total. */
export async function recordKeyAction(): Promise<number> {
  try {
    const n = (parseInt((await AsyncStorage.getItem(ACTIONS_KEY)) ?? '0', 10) || 0) + 1;
    await AsyncStorage.setItem(ACTIONS_KEY, String(n));
    return n;
  } catch {
    return 0;
  }
}
