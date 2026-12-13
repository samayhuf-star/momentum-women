// Pure rules for when the paywall is shown at "key moments" (besides right after onboarding
// and premium-gated features / Settings, which are user-initiated).

/** Show the paywall after every Nth completed workout (key action) for free users. */
export const KEY_ACTIONS_PER_PAYWALL = 3;

/** Local calendar day, YYYY-MM-DD. */
export function localDay(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Daily first open: once per local day, never for Pro, never before onboarding is done. */
export function shouldShowDailyPaywall(input: {
  isPro: boolean;
  onboarded: boolean;
  lastDailyDay: string | null;
  today: string;
}): boolean {
  if (input.isPro || !input.onboarded) return false;
  return input.lastDailyDay !== input.today;
}

/** After N key actions: true on the Nth, 2Nth, ... action for free users. */
export function shouldShowAfterKeyActions(input: {
  isPro: boolean;
  actionCount: number;
  every?: number;
}): boolean {
  const every = input.every ?? KEY_ACTIONS_PER_PAYWALL;
  if (input.isPro || input.actionCount <= 0 || every <= 0) return false;
  return input.actionCount % every === 0;
}
