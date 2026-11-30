import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';

/**
 * Acquisti in app con RevenueCat (react-native-purchases), come indicato nella guida Expo.
 * Le chiavi pubbliche dell'SDK si impostano come variabili d'ambiente al momento della build:
 *   EXPO_PUBLIC_REVENUECAT_IOS_KEY, EXPO_PUBLIC_REVENUECAT_ANDROID_KEY
 * (sono chiavi "pubbliche", pensate per stare dentro l'app). Senza chiave gli acquisti
 * restano disattivati e l'app lo dice: niente finti pagamenti.
 */
export const ENTITLEMENT = 'plus';

const key = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
});

let configured = false;

export type Offer = { id: 'monthly' | 'lifetime'; price: string; pkg: PurchasesPackage };

export const purchasesAvailable = () => !!key;

export function setupPurchases(onChange: (plus: boolean) => void): () => void {
  if (!key) return () => {};
  try {
    if (!configured) {
      Purchases.configure({ apiKey: key });
      configured = true;
    }
    const listener = (info: CustomerInfo) => onChange(!!info.entitlements.active[ENTITLEMENT]);
    Purchases.addCustomerInfoUpdateListener(listener);
    Purchases.getCustomerInfo().then(listener).catch(() => {});
    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  } catch {
    return () => {};
  }
}

/** Le offerte configurate su RevenueCat (offerta "current": pacchetti mensile e a vita). */
export async function loadOffers(): Promise<Offer[]> {
  if (!configured) return [];
  try {
    const o = await Purchases.getOfferings();
    const cur = o.current;
    if (!cur) return [];
    const out: Offer[] = [];
    if (cur.monthly) out.push({ id: 'monthly', price: cur.monthly.product.priceString, pkg: cur.monthly });
    if (cur.lifetime) out.push({ id: 'lifetime', price: cur.lifetime.product.priceString, pkg: cur.lifetime });
    return out;
  } catch {
    return [];
  }
}

export type BuyResult = 'ok' | 'cancelled' | 'error';

export async function buy(offer: Offer): Promise<BuyResult> {
  try {
    const r = await Purchases.purchasePackage(offer.pkg);
    return r.customerInfo.entitlements.active[ENTITLEMENT] ? 'ok' : 'error';
  } catch (e) {
    return (e as { userCancelled?: boolean })?.userCancelled ? 'cancelled' : 'error';
  }
}

export async function restore(): Promise<boolean | null> {
  if (!configured) return null;
  try {
    const info = await Purchases.restorePurchases();
    return !!info.entitlements.active[ENTITLEMENT];
  } catch {
    return null;
  }
}
