import {
  Outfit_300Light,
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
} from '@expo-google-fonts/outfit';
import { useFonts } from 'expo-font';
// task dei tasti nelle notifiche: va definito all'avvio, a livello di modulo
import '@/lib/notificationTask';
import { PlusProvider } from '@/lib/plus';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CelebrationHost } from '@/components/CelebrationHost';
import { IntroOverlay } from '@/components/IntroOverlay';
import { useReducedMotion } from 'react-native-reanimated';
import { SippProvider, useSipp } from '@/lib/store';
import { C } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Sul web un'app non deve comportarsi da pagina: niente selezione del testo
 * né menu "Copia" alla pressione prolungata (che interromperebbe i pulsanti + e −).
 */
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent =
    '*{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}' +
    'input,textarea{-webkit-user-select:text;user-select:text}';
  document.head.appendChild(style);
  document.addEventListener('contextmenu', (e) => e.preventDefault());
}

function Root() {
  const { ready, launchOnboarded } = useSipp();
  const reduceMotion = useReducedMotion();
  const [introDone, setIntroDone] = useState(false);
  const [fonts] = useFonts({
    Outfit_300Light,
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
  });
  const loaded = ready && fonts;

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);
  // entrata solo all'apertura dell'app, non subito dopo l'onboarding
  const showIntro = loaded && launchOnboarded && !reduceMotion && !introDone;

  if (!loaded) return <View style={{ flex: 1, backgroundColor: C.paper }} />;
  return (
    <View style={{ flex: 1, backgroundColor: C.paper, overflow: 'hidden' }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.paper }, animation: 'fade' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="bevi" />
        <Stack.Screen name="plus" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
      <CelebrationHost />
      {showIntro ? <IntroOverlay onDone={() => setIntroDone(true)} /> : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SippProvider>
        <PlusProvider>
          <Root />
        </PlusProvider>
      </SippProvider>
    </SafeAreaProvider>
  );
}
