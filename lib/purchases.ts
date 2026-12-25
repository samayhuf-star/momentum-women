import { Linking, Platform } from 'react-native';
import { freeTrialDays, type ProductLike } from './introOffer';
import { trackPurchaseCompleted, trackPurchaseRestored, trackPurchaseStarted } from './analytics';
import { ALL_PRODUCT_IDS, IAP_PRODUCT_IDS, PRODUCT_CATALOG, SUB_PRODUCT_IDS } from './pro';

// Native StoreKit 2 via expo-iap. No third-party purchase backend.
// Pro = an active subscription (weekly / monthly / yearly) OR the lifetime non-consumable.

export type Plan = (typeof PRODUCT_CATALOG)[number] & {
  price: string;
  trialDays: number | null;
};
export type BuyResult = 'purchased' | 'cancelled' | 'pending' | 'error';
export type PlansLoad = { plans: Plan[]; error: string | null };

type IapModule = typeof import('expo-iap');
type PurchaseLike = { productId?: string | null; id?: string | null };

let connecting: Promise<boolean> | null = null;
let connected = false;
let subs: { remove: () => void }[] = [];
let pendingBuy: { productId: string; resolve: (r: BuyResult) => void } | null = null;
const listeners = new Set<(isPremium: boolean) => void>();

const emit = (v: boolean) => listeners.forEach((cb) => cb(v));
const logErr = (action: string, e: unknown) =>
  console.log('[womentum-iap]', `${action} failed`, (e as { message?: string })?.message);
const loadIap = (): Promise<IapModule> => import('expo-iap');

/** Pure: does this list of owned product ids grant Pro? */
export function hasProEntitlement(ownedIds: readonly string[]): boolean {
  return ownedIds.some((id) => ALL_PRODUCT_IDS.includes(id));
}

async function ensureConnected(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  if (connected) return true;
  if (connecting) return connecting;
  connecting = (async () => {
    try {
      const iap = await loadIap();
      if (!(await iap.initConnection())) return false;
      subs.push(
        iap.purchaseUpdatedListener((purchase) => {
          void (async () => {
            const id = (purchase as PurchaseLike).productId ?? '';
            try {
              await iap.finishTransaction({ purchase, isConsumable: false });
            } catch (e) {
              logErr('finishTransaction', e);
            }
            const premium = await isPremium();
            emit(premium);
            if (premium) trackPurchaseCompleted(id);
            if (pendingBuy && (!pendingBuy.productId || pendingBuy.productId === id)) {
              pendingBuy.resolve(premium ? 'purchased' : 'error');
              pendingBuy = null;
            }
          })();
        }),
        iap.purchaseErrorListener((err) => {
          if (!pendingBuy) return;
          const code = String((err as { code?: unknown })?.code ?? '').toLowerCase();
          pendingBuy.resolve(code.includes('cancel') ? 'cancelled' : code.includes('defer') || code.includes('pending') ? 'pending' : 'error');
          pendingBuy = null;
        }),
      );
      connected = true;
      return true;
    } catch (e) {
      logErr('initConnection', e);
      return false;
    } finally {
      connecting = null;
    }
  })();
  return connecting;
}

export async function initIAP(): Promise<boolean> {
  return ensureConnected();
}

async function isPremium(): Promise<boolean> {
  if (!(await ensureConnected())) return false;
  try {
    const iap = await loadIap();
    if (await iap.hasActiveSubscriptions([...SUB_PRODUCT_IDS])) return true;
    const owned = await iap.getAvailablePurchases();
    return hasProEntitlement((owned as PurchaseLike[]).map((p) => p.productId || p.id || '').filter(Boolean));
  } catch (e) {
    logErr('entitlements', e);
    return false;
  }
}

export async function refreshEntitlements(): Promise<boolean> {
  return isPremium();
}

export function onEntitlementChange(cb: (isPremium: boolean) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export async function loadPlans(): Promise<PlansLoad> {
  const none = { plans: [], error: 'Plans unavailable right now. Please try again shortly.' };
  if (!(await ensureConnected())) return none;
  try {
    const iap = await loadIap();
    const [subProducts, lifetime] = await Promise.all([
      iap.fetchProducts({ skus: [...SUB_PRODUCT_IDS], type: 'subs' }),
      iap.fetchProducts({ skus: [...IAP_PRODUCT_IDS], type: 'in-app' }),
    ]);
    const byId = new Map<string, Record<string, unknown>>();
    for (const p of [...(subProducts ?? []), ...(lifetime ?? [])]) byId.set((p as { id: string }).id, p as unknown as Record<string, unknown>);
    const plans: Plan[] = [];
    for (const def of PRODUCT_CATALOG) {
      const p = byId.get(def.id);
      if (!p) continue;
      let trialDays: number | null = null;
      // 7-day free trial is Annual (yearly) ONLY. Weekly, monthly and lifetime never show trial wording,
      // even if the store were to report an introductory offer on them.
      if (def.kind === 'yearly') {
        trialDays = freeTrialDays(p as ProductLike);
        if (trialDays) {
          try {
            const eligible = await iap.isEligibleForIntroOfferIOS(def.id);
            if (eligible === false) trialDays = null;
          } catch {
            /* unknown: keep the store-reported trial */
          }
        }
      }
      plans.push({ ...def, price: String(p.displayPrice ?? ''), trialDays });
    }
    return plans.length ? { plans, error: null } : none;
  } catch (e) {
    logErr('fetchProducts', e);
    return none;
  }
}

export async function buy(plan: Plan): Promise<BuyResult> {
  if (!(await ensureConnected())) return 'error';
  try {
    const iap = await loadIap();
    trackPurchaseStarted(plan.id);
    const result = new Promise<BuyResult>((resolve) => {
      const timer = setTimeout(() => {
        if (pendingBuy) {
          pendingBuy = null;
          resolve('error');
        }
      }, 120_000);
      pendingBuy = {
        productId: plan.id,
        resolve: (r) => {
          clearTimeout(timer);
          resolve(r);
        },
      };
    });
    iap
      .requestPurchase({ type: plan.type, request: { apple: { sku: plan.id } } })
      .catch((e) => {
        logErr('requestPurchase', e);
        pendingBuy?.resolve('error');
        pendingBuy = null;
      });
    return await result;
  } catch (e) {
    logErr('buy', e);
    pendingBuy = null;
    return 'error';
  }
}

export async function restore(): Promise<boolean> {
  if (!(await ensureConnected())) return false;
  try {
    const iap = await loadIap();
    await iap.restorePurchases();
    const premium = await isPremium();
    emit(premium);
    if (premium) trackPurchaseRestored();
    return premium;
  } catch (e) {
    logErr('restorePurchases', e);
    return false;
  }
}

export async function manageSubscription(): Promise<void> {
  try {
    const iap = await loadIap();
    await iap.showManageSubscriptionsIOS();
  } catch {
    Linking.openURL('https://apps.apple.com/account/subscriptions').catch(() => {});
  }
}
