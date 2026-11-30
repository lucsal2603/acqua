import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useSipp } from '@/lib/store';
import { C } from '@/lib/theme';

/**
 * Collegamento diretto per registrare un bicchiere: sipp://bevi (app) oppure …/acqua/bevi (web).
 * Si usa con Comandi Rapidi di iOS ("Apri URL", anche con Siri), con le scorciatoie di Android
 * o da un segnalibro. Parametro facoltativo: ?ml=330. Registra una sola volta e torna a Oggi.
 */
export default function Bevi() {
  const { ready, settings, addDrink } = useSipp();
  const { ml } = useLocalSearchParams<{ ml?: string }>();
  const done = useRef(false);
  const amount = Math.round(Number(ml));
  const volume = Number.isFinite(amount) && amount >= 10 && amount <= 2000 ? amount : settings.quick.bicchiere;

  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    if (settings.onboarded) addDrink(volume, 'acqua', { src: 'quick' });
    router.replace(settings.onboarded ? '/' : '/onboarding');
  }, [ready, settings.onboarded, volume, addDrink]);

  return <View style={{ flex: 1, backgroundColor: C.paper }} />;
}
