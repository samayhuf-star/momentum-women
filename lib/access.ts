/**
 * Limited free mode. Without the `premium` entitlement the welcome workout of every programme and the
 * Strength basics programme stay open; every other programme is Pro and opens the paywall.
 */
export const FREE_PROGRAMME_IDS: readonly string[] = ['basics'];

export const programmeRequiresPro = (programmeId: string | null | undefined) =>
  !!programmeId && !FREE_PROGRAMME_IDS.includes(programmeId);

/** Session keys look like `<programme>-<week>-<day>` or `<programme>-welcome`. */
export function sessionRequiresPro(sessionKey: string | null | undefined): boolean {
  if (!sessionKey) return false;
  if (sessionKey.endsWith('-welcome')) return false;
  const programmeId = sessionKey.split('-')[0];
  return programmeRequiresPro(programmeId);
}

/** Whether starting this session should open the paywall instead. */
export const isLocked = (sessionKey: string | null | undefined, canTrain: boolean) => !canTrain && sessionRequiresPro(sessionKey);
