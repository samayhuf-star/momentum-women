import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Onboarding answers saved by app/onboarding.tsx (key kept in sync with ANSWERS_KEY there).
const ANSWERS_KEY = '@momentum_onboarding_answers';

export type Profile = { name: string; goal?: string; level?: string; focus: string[] };

const EMPTY: Profile = { name: '', focus: [] };

export function parseProfile(raw: string | null): Profile {
  if (!raw) return EMPTY;
  try {
    const a = JSON.parse(raw) as Record<string, string[] | undefined>;
    return { name: a.name?.[0] ?? '', goal: a.goal?.[0], level: a.level?.[0], focus: a.focus ?? [] };
  } catch {
    return EMPTY;
  }
}

/** Plan id suggested from the onboarding answers (falls back to the beginner plan). */
export function suggestedPlanId(p: Profile): string {
  if (p.focus.includes('Arms and back') && p.level && p.level !== 'New to training') return 'upper';
  if (p.level === 'Some experience' || p.level === 'Train regularly') return 'full-body';
  return 'beginner';
}

export function useProfile(): Profile {
  const [profile, setProfile] = useState<Profile>(EMPTY);
  useEffect(() => {
    AsyncStorage.getItem(ANSWERS_KEY)
      .then((raw) => setProfile(parseProfile(raw)))
      .catch(() => {});
  }, []);
  return profile;
}
