import { matchProgrammes, programmes, type Programme } from '../data/programmes.ts';

/**
 * Onboarding: the order of screens, the questions, answer checks and how answers pick a programme.
 * Pure functions only, so they can be tested with node.
 */

/** Screens before the paywall, in order. The paywall comes right after `trial`. */
export const ONBOARDING_ROUTES = [
  'intro',
  'name',
  'goal',
  'level',
  'place',
  'focus',
  'schedule',
  'reminders',
  'programmes',
  'benefits',
  'trial',
] as const;
export type OnboardingRoute = (typeof ONBOARDING_ROUTES)[number];
export const ONBOARDING_SCREENS = ONBOARDING_ROUTES.length;

/** 1-based position of a screen, for the progress bar. */
export const stepOf = (route: OnboardingRoute) => ONBOARDING_ROUTES.indexOf(route) + 1;

/** The screen after `route`, or the paywall after the last one. */
export function nextRoute(route: OnboardingRoute): string {
  const i = ONBOARDING_ROUTES.indexOf(route);
  return i >= 0 && i < ONBOARDING_ROUTES.length - 1 ? `/onboarding/${ONBOARDING_ROUTES[i + 1]}` : '/paywall';
}

export const GOALS = ['Get stronger', 'Tone up', 'Build a habit', 'Feel more energetic'] as const;
export const LEVELS = ['New to training', 'Some experience', 'Train regularly'] as const;
export const PLACES = ['At home, no equipment', 'At home with dumbbells', 'At the gym'] as const;
export const FOCUS = ['Legs and glutes', 'Core', 'Arms and back', 'Full body', 'Pilates and posture'] as const;
export const MINUTES = ['20', '30', 'any'] as const;
export const MINUTES_LABEL: Record<(typeof MINUTES)[number], string> = { '20': 'About 20 minutes', '30': 'About 30 minutes', any: 'No preference' };
export const DAYS = [2, 3, 4, 5] as const;
/** Reminder times offered as a tap list (24-hour HH:MM), plus "off". */
export const REMINDER_TIMES = ['07:00', '12:30', '18:00', '20:00'] as const;
export const REMINDER_OFF = 'off';
/** Used when reminders are turned on without a time picked yet. */
export const DEFAULT_REMINDER_TIME = '18:00';

/** Letters (any language), spaces, apostrophes and hyphens; must start with a letter. */
export const NAME_PATTERN = /^[\p{L}][\p{L} '\-]*$/u;

/** Returns the error to show under the name field, or null when the name is fine. */
export function validateName(raw: string | null | undefined): string | null {
  const name = (raw ?? '').trim();
  if (!name) return 'Please enter your first name.';
  if (!NAME_PATTERN.test(name)) return 'Use letters only. Spaces, apostrophes and hyphens are fine.';
  const letters = name.match(/\p{L}/gu)?.length ?? 0;
  if (letters < 2) return 'Your name needs at least 2 letters.';
  if (name.length > 30) return 'Please keep it to 30 characters.';
  return null;
}

/** A single choice that must be picked from `options`. */
export function validateChoice<T>(value: T | null | undefined, options: readonly T[]): string | null {
  if (value === null || value === undefined || (value as unknown) === '') return 'Pick one option to continue.';
  if (!options.includes(value)) return 'Pick one of the options shown.';
  return null;
}

/** A multi choice that needs at least one pick from `options`. */
export function validateMulti(values: readonly string[] | null | undefined, options: readonly string[]): string | null {
  if (!values || values.length === 0) return 'Pick at least one option to continue.';
  if (values.some((v) => !options.includes(v))) return 'Pick from the options shown.';
  return null;
}

/** Reminder time must be one of the offered times, or "off". */
export function validateReminder(value: string | null | undefined): string | null {
  if (!value) return 'Pick a time, or choose no reminders.';
  if (value !== REMINDER_OFF && !(REMINDER_TIMES as readonly string[]).includes(value)) return 'Pick one of the times shown.';
  return null;
}

/** "18:00" -> "6:00 PM". */
export function formatTime(hhmm: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return hhmm;
  const h = Number(m[1]);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${suffix}`;
}

export type Answers = {
  name: string;
  goal: string | null;
  level: string | null;
  place: string | null;
  focus: string[];
  minutes: string | null;
  days: number | null;
};

/** Focus answers mapped onto the programme training styles. */
const FOCUS_STYLES: Record<string, string[]> = {
  'Legs and glutes': ['Glutes and legs'],
  Core: ['Core'],
  'Arms and back': ['Strength basics'],
  'Full body': ['Strength basics', 'Pilates strength'],
  'Pilates and posture': ['Pilates strength'],
};

/** Filters saved on the plan, derived from the answers. */
export function filtersFrom(a: Pick<Answers, 'focus' | 'place' | 'minutes'>): { styles: string[]; length: number | null } {
  const styles = new Set<string>();
  a.focus.forEach((f) => (FOCUS_STYLES[f] ?? []).forEach((s) => styles.add(s)));
  if (a.place === 'At home, no equipment') styles.add('Bodyweight only');
  const length = a.minutes === '20' || a.minutes === '30' ? Number(a.minutes) : null;
  return { styles: [...styles], length };
}

const workoutsPerWeek = (p: Programme) => p.weeks[0].filter((d) => !d.rest).length;

const GOAL_BONUS: Record<string, Record<string, number>> = {
  'Get stronger': { basics: 2, glutes: 1 },
  'Tone up': { sculpt: 2, glutes: 1 },
  'Build a habit': { basics: 1, pilates: 1 },
  'Feel more energetic': { pilates: 1, sculpt: 1 },
};
const LEVEL_BONUS: Record<string, Record<string, number>> = {
  'New to training': { basics: 2, sculpt: 1, pilates: 1 },
  'Some experience': { sculpt: 1, glutes: 1 },
  'Train regularly': { glutes: 2, sculpt: 1 },
};

/** How well a programme fits the answers. Higher is better. */
export function scoreProgramme(p: Programme, a: Answers): number {
  let score = 0;
  const { styles } = filtersFrom(a);
  score += 2 * styles.filter((s) => s !== 'Bodyweight only' && p.styles.includes(s)).length;
  const needsKit = !p.styles.includes('Bodyweight only');
  if (a.place === 'At home, no equipment') score += needsKit ? -3 : 3;
  else if (a.place && p.styles.includes('Dumbbells')) score += 1;
  score += GOAL_BONUS[a.goal ?? '']?.[p.id] ?? 0;
  score += LEVEL_BONUS[a.level ?? '']?.[p.id] ?? 0;
  if (a.days) score -= Math.abs(workoutsPerWeek(p) - a.days);
  return score;
}

/**
 * Programmes that match the answers, best first. Uses `matchProgrammes` on the derived filters,
 * relaxing the length and then the styles when nothing matches, so there is always a list.
 */
export function programmesFor(a: Answers): Programme[] {
  const { styles, length } = filtersFrom(a);
  const focusStyles = styles.filter((s) => s !== 'Bodyweight only');
  let list = matchProgrammes(focusStyles, length);
  if (!list.length) list = matchProgrammes(focusStyles, null);
  if (!list.length) list = programmes;
  return list
    .map((p, i) => ({ p, i, s: scoreProgramme(p, a) }))
    .sort((x, y) => y.s - x.s || x.i - y.i)
    .map((x) => x.p);
}

/** True once the questions that drive matching have answers. */
export const hasAnswers = (a: Answers) => !!(a.goal || a.level || a.place || a.focus.length || a.minutes || a.days);
