# Sipp 💧

*Sipp* significa "sorso". Water tracker minimalista, interattivo e leggermente gamificato per iOS e Android (Expo SDK 58 / React Native).

![Anteprima](anteprima.png)

Video dell'animazione: [`anteprima.mp4`](anteprima.mp4)

## Funzionalità

- **Obiettivo su misura**: 33 ml per kg di peso, più attività fisica (sedentario → intenso) ed esigenze individuali (clima caldo, gravidanza, allattamento). Si può anche impostare a mano.
- **Registrazione rapida**: tazza 150, bicchiere 250, bottiglia 500, borraccia 750 ml, con "Annulla" immediato.
- **Acqua viva**: la schermata si riempie con onde in parallasse; a ogni sorso il livello sale con un leggero rimbalzo, salgono le bolle e il testo diventa bianco quando l'acqua lo sommerge.
- **Linea del ritmo**: mostra dove dovresti essere a quest'ora (ritmo lineare tra sveglia e sonno).
- **Promemoria intelligenti**: notifiche solo negli orari in cui saresti indietro sul ritmo; ogni sorso le riprogramma, quindi se bevi abbastanza non arrivano.
- **Storico**: giorno (ora per ora e registro), settimana (provette d'acqua), mese (calendario che si riempie).
- **Serie e traguardi**: giorni consecutivi a obiettivo, 13 medaglie da sbloccare con notifica di festa.
- **Widget**: su iPhone mostra il progresso e permette di aggiungere 150/250/500 ml direttamente dalla Home (anche ad app chiusa, poi si sincronizza); su Android mostra il progresso.

## Design

- **Liquid Glass**: su iOS 26 vetro nativo (`expo-glass-effect`) e tab bar di sistema; altrove una ricostruzione con sfocatura, riflessi e bordi luminosi.
- **Tipografia**: Outfit (geometrica, come il marchio) per titoli e numeri grandi; JetBrains Mono per le etichette.
- **Colori**: carta fredda, inchiostro quasi nero, l'azzurro del punto del marchio `#0A95FF`. I titoli finiscono con il punto azzurro.
- **Movimento** (`src/lib/motion.ts`): uscita morbida `cubic-bezier(0.23, 1, 0.32, 1)`, micro-interazioni elastiche `cubic-bezier(0.34, 1.9, 0.45, 1)`, loop ambientali lenti.

## Struttura

```
src/app/            schermate (Expo Router): (tabs)/index, storico, traguardi, profilo, onboarding
src/components/     Glass, Water, WaterText, Effects, Controls, Icons, Typo…
src/lib/            store, calcolo obiettivo, statistiche, traguardi, promemoria, widget
src/widgets/        widget iOS (SwiftUI) e Android (Jetpack Compose) con expo-widgets
```

## Provarla

1. `npm install`
2. Anteprima veloce nel browser: `npx expo start --web`
3. Sul telefono servono widget e notifiche, quindi una **development build** (non Expo Go):
   `npx eas-cli@latest build --profile development --platform ios` (oppure `android`),
   poi `npx expo start`.

## Pubblicarla

- Identificativo: `com.lucsal2603.sipp` (in `app.json`); dopo la prima pubblicazione non si può cambiare.
- Nome consigliato sugli store: **Sipp – Promemoria Acqua**.
- `npx eas-cli@latest build` e poi `npx eas-cli@latest submit`.
