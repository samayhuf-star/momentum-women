import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { initIAP, onEntitlementChange, refreshEntitlements } from '../lib/purchases';

/** Android is 100% free with ads: every Pro feature is unlocked and no purchase UI is shown. iOS unchanged. */
const ANDROID_FREE = Platform.OS === 'android';

type ProContextValue = { isPro: boolean; loading: boolean; refresh: () => Promise<boolean> };

const ProContext = createContext<ProContextValue>({ isPro: ANDROID_FREE, loading: !ANDROID_FREE, refresh: async () => ANDROID_FREE });

export function ProProvider({ children }: { children: React.ReactNode }) {
  const [isPro, setIsPro] = useState(ANDROID_FREE);
  const [loading, setLoading] = useState(!ANDROID_FREE);

  const refresh = async () => {
    if (ANDROID_FREE) return true;
    const entitled = await refreshEntitlements();
    setIsPro(entitled);
    return entitled;
  };

  useEffect(() => {
    if (ANDROID_FREE) return;
    let alive = true;
    (async () => {
      await initIAP();
      const entitled = await refreshEntitlements();
      if (alive) {
        setIsPro(entitled);
        setLoading(false);
      }
    })();
    const off = onEntitlementChange((value) => {
      if (alive) setIsPro(value);
    });
    return () => {
      alive = false;
      off();
    };
  }, []);

  return <ProContext.Provider value={{ isPro, loading, refresh }}>{children}</ProContext.Provider>;
}

export const usePro = () => useContext(ProContext);
