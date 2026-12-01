# Funzioni native: cosa c'è, cosa manca, come farlo

Stato a novembre 2026. Niente di questo elenco viene spacciato per funzionante se non è
stato provato su un dispositivo vero. L'ambiente cloud non ha Xcode, simulatori né telefoni:
le parti native sono **compilate** (i bundle iOS e Android si generano senza errori) ma
**non ancora provate su un dispositivo**.

| Funzione | Stato | Dove |
|---|---|---|
| Promemoria locali | fatto, da verificare sul telefono | `src/lib/reminders.ts` |
| Tasto "Ho bevuto un bicchiere" nella notifica | fatto, da verificare | Android: task in background. iOS: il tasto apre Sipp un istante e registra |
| Tasto "Tra 15 minuti" | solo Android, da verificare | `src/lib/notificationTask.ts` |
| Widget nella schermata Home (iOS e Android) | scritto con `expo-widgets`, da verificare | `src/widgets/` |
| Widget nella schermata di blocco (iOS) | scritto (formati circolare e rettangolare), da verificare | `src/widgets/SippWidget.ios.tsx` |
| Registrazione dal widget (iOS) | scritta, da verificare | pulsante interattivo "+250" |
| App per Apple Watch (schermata unica, +1 bicchiere, sincronizzazione con iPhone) | scritta in SwiftUI, progetto Xcode verificato, **da compilare e provare** | `targets/watch/`, `modules/sipp-watch/` |
| Collegamento diretto `sipp://bevi` | **fatto e provato sul web** | `src/app/bevi.tsx` |
| Siri / Comandi Rapidi | **possibile già oggi col collegamento**; App Intents nativi non fatti | vedi sotto |
| Apple Salute (HealthKit) | non fatto | vedi sotto |
| Health Connect (Android) | non fatto | vedi sotto |

## Provare sul telefono (serve per tutto quanto sopra)
Expo Go non basta: widget, task manager e categorie di notifica richiedono codice nativo.
```bash
npx eas-cli@latest build --profile development --platform ios      # oppure android
```
Poi installa la build, avvia `npx expo start --dev-client` e apri Sipp dall'app appena installata.
Per Android il profilo `preview` produce un APK da installare direttamente.

## Apple Watch
Com'è fatta:
- **Notifiche al polso:** i promemoria dell'iPhone arrivano da soli sull'orologio quando
  l'iPhone è bloccato (lo fa iOS). Toccando la notifica si apre l'app Sipp sull'orologio.
  Il tasto "Ho bevuto un bicchiere" sull'orologio segna il bicchiere dal polso.
- **Una sola schermata:** anello di avanzamento, "5 su 7", ora del prossimo bicchiere (o
  "Obiettivo raggiunto") e il pulsante "+ Bicchiere" con vibrazione.
- **Sincronizzazione:** l'iPhone manda all'orologio lo stato del giorno a ogni cambiamento
  (WatchConnectivity, contesto applicativo: arriva anche se l'app sull'orologio è chiusa).
  I bicchieri segnati sul polso arrivano all'iPhone subito se è raggiungibile, altrimenti in
  coda appena possibile, e vengono uniti allo storico senza doppioni. Niente server: i dati
  passano solo tra i tuoi dispositivi.

Come è costruita:
- `targets/watch/`: app watchOS in SwiftUI (watchOS 10+, Apple Watch Series 4 e successivi),
  aggiunta al progetto Xcode da `@bacons/apple-targets` (bundle `com.lucsal2603.sipp.watchkitapp`).
- `modules/sipp-watch/`: modulo Expo locale in Swift per l'iPhone (WatchConnectivity).
- `src/lib/watch.ts`: invio dello stato e unione dei bicchieri dal polso.

Cosa è stato verificato qui: il prebuild genera correttamente il target dell'orologio,
incorporato nell'app iPhone; i bundle JavaScript si compilano. **Non** è stato possibile
compilare lo Swift (serve un Mac con Xcode o una build EAS) né provarlo su un orologio vero.

Provarla sull'orologio:
- Con la distribuzione interna (ad hoc) anche l'Apple Watch va registrato come dispositivo,
  e il suo identificativo (UDID) non si ottiene con il QR code: è scomodo.
- **Consigliato TestFlight** (test interno): nessuna registrazione di dispositivi, l'app
  per l'orologio si installa da sola dall'app Watch sull'iPhone. Serve caricare la build su
  App Store Connect (non è una pubblicazione: la vedono solo i tester che inviti, e il test
  interno non passa dalla revisione). Comandi, solo con la tua approvazione:
  `npx eas-cli@latest build --profile production --platform ios` e poi `npx eas-cli@latest submit --platform ios`.

## Siri e Comandi Rapidi (iOS)
**Possibile già oggi, senza altro codice:**
1. Apri Comandi Rapidi, tocca +, poi Aggiungi azione e scegli "Apri URL".
2. URL: `sipp://bevi` (un bicchiere) oppure `sipp://bevi?ml=500` (quantità a scelta, in ml).
3. Chiama il comando "Ho bevuto": ora puoi dire "Ehi Siri, ho bevuto" o aggiungerlo alla schermata Home.

**Versione nativa (App Intents, Siri senza configurazione):** serve un modulo Swift locale
(`npx create-expo-module --local`) con un `AppIntent` che scrive nell'App Group condiviso
col widget, più un `AppShortcutsProvider`. È circa una giornata di lavoro e va provata su un iPhone.

## Android: scorciatoie
- Il collegamento `sipp://bevi` funziona già: si può creare una scorciatoia sulla schermata
  Home con app come "Shortcut Maker" o una routine di Google Assistant.
- Nativo: le scorciatoie statiche (pressione lunga sull'icona) richiedono un config plugin
  che aggiunga `shortcuts.xml`; i riquadri delle Impostazioni rapide un `TileService` nativo.

## Apple Salute (HealthKit)
Passaggi reali:
1. `npx expo install @kingstinct/react-native-healthkit` e aggiungi il plugin in `app.json`
   con i testi di utilizzo (`NSHealthShareUsageDescription`, `NSHealthUpdateUsageDescription`).
2. Abilita la capability HealthKit (la fa il plugin; serve un account Apple Developer).
3. Chiedi solo il permesso di **scrittura** di `HKQuantityTypeIdentifierDietaryWater` (acqua)
   ed eventualmente `DietaryCaffeine`.
4. A ogni registrazione o eliminazione: scrivi o rimuovi il campione (salvando il suo UUID nella bevuta).
5. Regole App Store: spiega nell'app perché usi i dati sanitari, non usarli mai per la
   pubblicità, dichiarali nella privacy policy e in App Store Connect (sezione Salute e fitness).

## Health Connect (Android)
1. `npx expo install react-native-health-connect expo-health-connect` e aggiungi il plugin.
2. Permesso `android.permission.health.WRITE_HYDRATION` e tipo di record `Hydration`.
3. Google Play richiede il modulo di dichiarazione Health Connect nella Console e una
   privacy policy che copra i dati sanitari.

## Notifiche: limiti da sapere
- iOS tiene al massimo 64 notifiche programmate: Sipp ne programma fino a 60 e le ricalcola a ogni apertura.
- Android 13+: il permesso si chiede al momento. Alcuni produttori (Xiaomi, Huawei, Samsung)
  possono bloccare le notifiche per risparmiare batteria: va spiegato come escludere Sipp dall'ottimizzazione.
- Web: i promemoria arrivano solo con la pagina aperta (i browser sospendono i timer); i tasti nelle notifiche non sono supportati.
