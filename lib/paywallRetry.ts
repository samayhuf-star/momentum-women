/** Whether the paywall should show Retry after StoreKit plans fail to load. */
export function shouldShowPaywallRetry(opts: {
  loading: boolean;
  error: string | null;
  planCount: number;
}): boolean {
  if (opts.loading) return false;
  return Boolean(opts.error) || opts.planCount === 0;
}
