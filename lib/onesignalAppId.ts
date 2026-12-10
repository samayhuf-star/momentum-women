const UNSET = new Set(['', 'PENDING']);

/**
 * Public OneSignal App ID. A real build-env value wins. Empty or PENDING
 * falls through to the app.json extra fallback so startup can still initialize.
 */
export function resolveOneSignalAppId(
  envValue: string | undefined,
  configValue: string | undefined,
): string {
  for (const raw of [envValue, configValue]) {
    const id = (raw ?? '').trim();
    if (id && !UNSET.has(id.toUpperCase())) return id;
  }
  return '';
}
