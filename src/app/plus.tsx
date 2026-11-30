import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Backdrop';
import { Glass } from '@/components/Glass';
import { Icon } from '@/components/Icons';
import { PressableScale } from '@/components/PressableScale';
import { Reveal } from '@/components/Reveal';
import { T } from '@/components/Typo';
import { ALWAYS_FREE, PLUS_BENEFITS } from '@/lib/features';
import { stagger } from '@/lib/motion';
import { usePlus } from '@/lib/plus';
import type { Offer } from '@/lib/purchases';
import { C, F } from '@/lib/theme';

const PRIVACY_URL = 'https://github.com/lucsal2603/acqua/blob/main/docs/PRIVACY.md';
const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const MANAGE_URL = Platform.OS === 'android' ? 'https://play.google.com/store/account/subscriptions' : 'https://apps.apple.com/account/subscriptions';

/** Prezzi di riferimento: quelli veri arrivano dallo store, nella valuta dell'utente. */
const PLANS: { id: Offer['id']; title: string; fallback: string; note: string }[] = [
  { id: 'lifetime', title: 'Per sempre', fallback: '19,99 €', note: 'Un pagamento solo' },
  { id: 'monthly', title: 'Mensile', fallback: '1,99 € al mese', note: 'Disdici quando vuoi' },
];

export default function PlusScreen() {
  const insets = useSafeAreaInsets();
  // aperta alla fine della registrazione iniziale: si chiude verso Oggi
  const { da } = useLocalSearchParams<{ da?: string }>();
  const welcome = da === 'benvenuto';
  const { plus, available, offers, loadingOffers, refreshOffers, buy, restore } = usePlus();
  const [sel, setSel] = useState<Offer['id']>('lifetime');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => refreshOffers(), [refreshOffers]);

  const offer = offers.find((o) => o.id === sel);
  const canBuy = available && !!offer && !busy;
  const close = () => (router.canGoBack() ? router.back() : router.replace(welcome ? '/' : '/profilo'));

  const onBuy = async () => {
    if (!offer) return;
    setBusy(true);
    setMsg(null);
    const r = await buy(offer);
    setBusy(false);
    if (r === 'ok') {
      setMsg('Benvenuto in Sipp Plus. Grazie!');
      if (welcome) setTimeout(close, 1200);
    }
    else if (r === 'error') setMsg('L’acquisto non è andato a buon fine. Non ti è stato addebitato nulla: riprova più tardi.');
  };
  const onRestore = async () => {
    setBusy(true);
    const r = await restore();
    setBusy(false);
    setMsg(r === null ? 'Non è stato possibile controllare gli acquisti. Riprova.' : r ? 'Acquisto ripristinato.' : 'Non abbiamo trovato acquisti di Sipp Plus su questo account.');
  };

  const unavailable = !available
    ? Platform.OS === 'web'
      ? 'Sipp Plus si acquista dall’app per iPhone, non dal sito.'
      : 'Gli acquisti non sono ancora attivi in questa versione dell’app.'
    : !loadingOffers && !offers.length
      ? 'Al momento i prezzi non sono disponibili. Controlla la connessione e riprova.'
      : null;

  return (
    <View style={styles.root}>
      <Backdrop />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40, paddingHorizontal: 24 }} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <PressableScale onPress={close} scaleTo={0.88} accessibilityLabel="Chiudi">
            <Glass radius={999} interactive style={styles.close}>
              <Icon name="close" size={18} />
            </Glass>
          </PressableScale>
        </View>

        <Reveal>
          <T variant="title" size={44} style={{ lineHeight: 48 }} dot>
            Sipp Plus
          </T>
          <T variant="body" style={{ marginTop: 8, lineHeight: 22 }}>
            {plus
              ? 'Hai Sipp Plus: grazie per sostenere Sipp.'
              : welcome
                ? 'Il tuo obiettivo è pronto e Sipp è gratis. Se vuoi qualcosa in più, c’è Plus.'
                : 'Qualcosa in più per chi vuole capire meglio le proprie abitudini.'}
          </T>
        </Reveal>

        <Reveal delay={stagger} style={{ marginTop: 22 }}>
          <Glass radius={26} style={{ paddingHorizontal: 18 }}>
            {PLUS_BENEFITS.map((b, i) => (
              <View key={b.title} style={[styles.benefit, i > 0 && styles.border]}>
                <View style={styles.benefitIcon}>
                  <Icon name={b.icon} size={20} color={C.dot} />
                </View>
                <View style={{ flex: 1 }}>
                  <T variant="headline" size={16}>
                    {b.title}
                  </T>
                  <T variant="body" size={13} color={C.muted} style={{ lineHeight: 18 }}>
                    {b.text}
                  </T>
                </View>
                {plus ? <Icon name="check" size={18} color={C.success} stroke={2.4} /> : null}
              </View>
            ))}
          </Glass>
        </Reveal>

        {plus ? (
          <Reveal delay={stagger * 2} style={{ marginTop: 22 }}>
            <PressableScale onPress={() => Linking.openURL(MANAGE_URL)} scaleTo={0.97}>
              <View style={[styles.primary, { backgroundColor: C.ink }]}>
                <T style={styles.primaryText}>Gestisci l’abbonamento</T>
              </View>
            </PressableScale>
          </Reveal>
        ) : (
          <>
            <Reveal delay={stagger * 2} style={{ marginTop: 22, gap: 10 }}>
              {PLANS.map((p) => {
                const on = sel === p.id;
                const price = offers.find((o) => o.id === p.id)?.price ?? p.fallback;
                return (
                  <PressableScale key={p.id} onPress={() => setSel(p.id)} scaleTo={0.97} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${p.title}, ${price}. ${p.note}`}>
                    <View style={[styles.plan, on && styles.planOn]}>
                      <View style={{ flex: 1 }}>
                        <T variant="headline" size={17}>
                          {p.title}
                        </T>
                        <T variant="body" size={13} color={C.muted}>
                          {p.note}
                        </T>
                      </View>
                      <T variant="headline" size={17}>
                        {price}
                      </T>
                      <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
                    </View>
                  </PressableScale>
                );
              })}
            </Reveal>

            <Reveal delay={stagger * 3} style={{ marginTop: 18 }}>
              <PressableScale onPress={canBuy ? onBuy : undefined} haptic={canBuy ? 'medium' : 'none'} accessibilityState={{ disabled: !canBuy }}>
                <View style={[styles.primary, !canBuy && { opacity: 0.45 }]}>
                  <T style={styles.primaryText}>{busy ? 'Un momento…' : sel === 'lifetime' ? 'Sblocca per sempre' : 'Abbonati'}</T>
                </View>
              </PressableScale>
              {unavailable ? (
                <T variant="body" size={13} color={C.inkSoft} style={{ textAlign: 'center', marginTop: 10 }}>
                  {unavailable}
                </T>
              ) : null}
              {welcome ? (
                <PressableScale onPress={close} scaleTo={0.97} style={{ marginTop: 10 }} accessibilityLabel="Continua gratis">
                  <View style={styles.secondary}>
                    <T style={styles.secondaryText}>Continua gratis</T>
                  </View>
                </PressableScale>
              ) : null}
            </Reveal>
          </>
        )}

        {msg ? (
          <T variant="body" size={14} color={C.ink} style={{ textAlign: 'center', marginTop: 14 }} accessibilityLiveRegion="polite">
            {msg}
          </T>
        ) : null}

        <Reveal delay={stagger * 4} style={{ marginTop: 18, alignItems: 'center' }}>
          {available ? (
            <Pressable onPress={onRestore} style={styles.link} accessibilityRole="button">
              <T style={styles.linkText}>Ripristina acquisti</T>
            </Pressable>
          ) : null}
          <T variant="body" size={12} color={C.muted} style={{ textAlign: 'center', lineHeight: 17, marginTop: 6 }}>
            Il piano mensile si rinnova automaticamente ogni mese finché non lo disdici dalle impostazioni del tuo account {Platform.OS === 'android' ? 'Google Play' : 'Apple'}, almeno 24 ore prima del rinnovo. Il pagamento è addebitato sull’account alla conferma. “Per sempre” è un pagamento unico.
          </T>
          <View style={{ flexDirection: 'row', gap: 18, marginTop: 8 }}>
            <Pressable onPress={() => Linking.openURL(PRIVACY_URL)} style={styles.link} accessibilityRole="link">
              <T style={styles.smallLink}>Privacy</T>
            </Pressable>
            <Pressable onPress={() => Linking.openURL(TERMS_URL)} style={styles.link} accessibilityRole="link">
              <T style={styles.smallLink}>Termini d’uso</T>
            </Pressable>
          </View>
        </Reveal>

        <Reveal delay={stagger * 5} style={{ marginTop: 20 }}>
          <View style={styles.free}>
            <T variant="headline" size={15}>
              Sempre gratis, anche senza Plus
            </T>
            <T variant="body" size={13} color={C.inkSoft} style={{ marginTop: 4, lineHeight: 19 }}>
              {ALWAYS_FREE.join(', ').replace(/^./, (c) => c.toUpperCase())}. Nessuna pubblicità.
            </T>
          </View>
        </Reveal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper },
  head: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 6 },
  close: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  border: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(11,18,22,0.1)' },
  benefitIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(10,149,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 2, borderColor: 'rgba(11,18,22,0.08)' },
  planOn: { borderColor: C.dot, backgroundColor: C.white },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: 'rgba(11,18,22,0.25)', alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: C.dot },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.dot },
  primary: { height: 58, borderRadius: 999, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: F.semibold, fontSize: 17, color: C.white },
  secondary: { height: 54, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11,18,22,0.06)' },
  secondaryText: { fontFamily: F.semibold, fontSize: 17, color: C.ink },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  linkText: { fontFamily: F.semibold, fontSize: 15, color: C.azureDeep },
  smallLink: { fontFamily: F.medium, fontSize: 13, color: C.inkSoft, textDecorationLine: 'underline' },
  free: { padding: 16, borderRadius: 22, backgroundColor: 'rgba(11,18,22,0.04)' },
});
