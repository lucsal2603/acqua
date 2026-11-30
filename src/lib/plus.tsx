import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { buy as buyOffer, BuyResult, loadOffers, Offer, purchasesAvailable, restore as restorePurchases, setupPurchases } from './purchases';

/** Stato di Sipp Plus. L'ultimo stato noto resta in memoria, così Plus funziona anche offline. */
const CACHE = 'sipp.v2.plus';

type PlusState = {
  plus: boolean;
  /** gli acquisti sono configurati su questo dispositivo (app con chiave RevenueCat) */
  available: boolean;
  offers: Offer[];
  loadingOffers: boolean;
  refreshOffers: () => void;
  buy: (o: Offer) => Promise<BuyResult>;
  restore: () => Promise<boolean | null>;
};

const Ctx = createContext<PlusState | null>(null);

export function usePlus(): PlusState {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePlus fuori da PlusProvider');
  return c;
}

export function PlusProvider({ children }: { children: ReactNode }) {
  const [plus, setPlus] = useState(false);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loadingOffers, setLoading] = useState(false);
  const available = purchasesAvailable();

  const apply = useCallback((v: boolean) => {
    setPlus(v);
    AsyncStorage.setItem(CACHE, v ? '1' : '0');
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(CACHE).then((v) => {
      if (v === '1') setPlus(true);
    });
    return setupPurchases(apply);
  }, [apply]);

  const refreshOffers = useCallback(() => {
    if (!available) return;
    setLoading(true);
    loadOffers()
      .then(setOffers)
      .finally(() => setLoading(false));
  }, [available]);

  const buy = useCallback(
    async (o: Offer) => {
      const r = await buyOffer(o);
      if (r === 'ok') apply(true);
      return r;
    },
    [apply]
  );

  const restore = useCallback(async () => {
    const r = await restorePurchases();
    if (r !== null) apply(r);
    return r;
  }, [apply]);

  return <Ctx.Provider value={{ plus, available, offers, loadingOffers, refreshOffers, buy, restore }}>{children}</Ctx.Provider>;
}
