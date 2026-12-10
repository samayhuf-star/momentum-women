/** Saved plan and onboarding answers. Pure, so loading old or broken saves can be tested. */

export type PlanState = {
  programmeId: string | null;
  startKey: string | null;
  styles: string[];
  length: number | null;
  reminders: boolean;
  onboarded: boolean;
  // Onboarding answers (added after the first redesign build; older saves lack them).
  name: string;
  goal: string | null;
  level: string | null;
  place: string | null;
  focus: string[];
  minutes: string | null;
  days: number | null;
  reminderTime: string | null;
  remindersAsked: boolean;
};

export const EMPTY_PLAN: PlanState = {
  programmeId: null,
  startKey: null,
  styles: [],
  length: null,
  reminders: false,
  onboarded: false,
  name: '',
  goal: null,
  level: null,
  place: null,
  focus: [],
  minutes: null,
  days: null,
  reminderTime: null,
  remindersAsked: false,
};

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Parse a saved plan. Unknown, missing or wrongly typed fields fall back to the empty plan. */
export function normalizePlanState(raw: string | null | undefined): PlanState {
  if (!raw) return { ...EMPTY_PLAN };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ...EMPTY_PLAN };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ...EMPTY_PLAN };
  const d = data as Record<string, unknown>;
  return {
    programmeId: str(d.programmeId),
    startKey: str(d.startKey),
    styles: strList(d.styles),
    length: num(d.length),
    reminders: d.reminders === true,
    onboarded: d.onboarded === true,
    name: str(d.name)?.trim() ?? '',
    goal: str(d.goal),
    level: str(d.level),
    place: str(d.place),
    focus: strList(d.focus),
    minutes: str(d.minutes),
    days: num(d.days),
    reminderTime: str(d.reminderTime),
    remindersAsked: d.remindersAsked === true,
  };
}

/** Answers saved by the earlier single-screen onboarding ({ key: string[] }), used to prefill. */
export function legacyAnswers(raw: string | null | undefined): Partial<PlanState> {
  if (!raw) return {};
  try {
    const a = JSON.parse(raw) as Record<string, unknown>;
    if (!a || typeof a !== 'object') return {};
    const first = (k: string) => {
      const list = strList(a[k]);
      return list[0] ?? null;
    };
    const out: Partial<PlanState> = {};
    const name = first('name');
    if (name) out.name = name.trim();
    const goal = first('goal');
    if (goal) out.goal = goal;
    const level = first('level');
    if (level) out.level = level;
    const focus = strList(a.focus);
    if (focus.length) out.focus = focus;
    return out;
  } catch {
    return {};
  }
}
