// Sul web non si vende nulla: Sipp Plus si acquista solo dall'app (App Store / Google Play).
export const ENTITLEMENT = 'plus';
export type Offer = { id: 'monthly' | 'lifetime'; price: string; pkg: unknown };
export type BuyResult = 'ok' | 'cancelled' | 'error';
export const purchasesAvailable = () => false;
export const setupPurchases = (_onChange: (plus: boolean) => void) => () => {};
export const loadOffers = async (): Promise<Offer[]> => [];
export const buy = async (_o: Offer): Promise<BuyResult> => 'error';
export const restore = async (): Promise<boolean | null> => null;
