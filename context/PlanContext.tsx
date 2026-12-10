import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dayKey, mondayOf } from '../lib/week';
import { filtersFrom } from '../lib/onboarding';
import { EMPTY_PLAN, legacyAnswers, normalizePlanState, type PlanState } from '../lib/planState';

export type { PlanState };

/** Answers that onboarding screens save one at a time. */
export type AnswerPatch = Partial<Pick<PlanState, 'name' | 'goal' | 'level' | 'place' | 'focus' | 'minutes' | 'days' | 'reminderTime' | 'reminders' | 'remindersAsked'>>;

type PlanContextType = PlanState & {
  loading: boolean;
  setFilters: (styles: string[], length: number | null) => void;
  setAnswers: (patch: AnswerPatch) => Promise<void>;
  chooseProgramme: (id: string) => Promise<void>;
  setReminders: (on: boolean) => Promise<void>;
  finishOnboarding: () => Promise<void>;
  reset: () => Promise<void>;
};

const KEY = '@momentum_women_plan';
/** Answers saved by the earlier single-screen onboarding; read once to prefill. */
const LEGACY_ANSWERS_KEY = '@momentum_onboarding_answers';
const PlanContext = createContext<PlanContextType | undefined>(undefined);

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PlanState>(EMPTY_PLAN);
  const [loading, setLoading] = useState(true);

  // Two saves can run back to back in one handler, so read the latest state from a ref, not the render closure.
  const latest = useRef(state);
  latest.current = state;

  useEffect(() => {
    (async () => {
      try {
        const [[, raw], [, legacy]] = await AsyncStorage.multiGet([KEY, LEGACY_ANSWERS_KEY]);
        const saved = normalizePlanState(raw);
        const next = saved.name ? saved : { ...saved, ...legacyAnswers(legacy) };
        latest.current = next;
        setState(next);
      } catch (e) {
        console.log('Plan load error', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const commit = async (patch: Partial<PlanState>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setState(next);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  };

  const value: PlanContextType = {
    ...state,
    loading,
    setFilters: (styles, length) => { commit({ styles, length }); },
    setAnswers: (patch) => {
      const merged = { ...latest.current, ...patch };
      // Focus, place and length also drive the programme filters.
      const filters = 'focus' in patch || 'place' in patch || 'minutes' in patch ? filtersFrom(merged) : {};
      return commit({ ...patch, ...filters });
    },
    chooseProgramme: (id) => commit({ programmeId: id, startKey: dayKey(mondayOf()) }),
    setReminders: (on) => commit({ reminders: on, remindersAsked: true }),
    finishOnboarding: () => commit({ onboarded: true }),
    reset: async () => {
      latest.current = EMPTY_PLAN;
      setState(EMPTY_PLAN);
      await AsyncStorage.removeItem(KEY);
    },
  };

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan() {
  const ctx = useContext(PlanContext);
  if (!ctx) throw new Error('usePlan must be used within PlanProvider');
  return ctx;
}
