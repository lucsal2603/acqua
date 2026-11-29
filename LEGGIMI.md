# Sipp 💧

*Sipp* significa "sorso". Water tracker minimalista, interattivo e leggermente gamificato per iOS e Android (Expo SDK 58 / React Native).

![Anteprima](anteprima.png)

Video dell'animazione: [`anteprima.mp4`](anteprima.mp4) · Prova nel browser: https://lucsal2603.github.io/acqua/

## Funzionalità

- **Obiettivo su misura**: 33 ml per kg di peso, più attività fisica (sedentario → intenso) ed esigenze individuali (clima caldo, gravidanza, allattamento). Si può anche impostare a mano.
- **Niente millilitri da indovinare**: imposti una volta nel Profilo quanto tengono il *tuo* bicchiere, la *tua* bottiglietta e la *tua* borraccia; poi tocchi "Ho finito la borraccia". Per le altre bevande: tazzina, tazza, lattina… I progressi si contano in bicchieri; "Annulla" immediato.
- **Solo una parte**: un cursore con il contenitore che si riempie (qualche sorso, metà, quasi tutta, tutta).
- **Se non apri l'app**: il giorno dopo alle 16 "Oggi non hai ancora segnato niente" (ricorda la serie se c'è), poi dopo 2 e 3 giorni, una settimana e due settimane; dal secondo giorno i promemoria normali si fermano. Ogni apertura riprogramma tutto. Si disattiva nel Profilo.
- **Riepilogo della sera**: "quante volte hai riempito la borraccia oggi?" con un contatore per contenitore; compare la sera nella home e arriva come notifica un'ora e mezza prima di dormire.
- **Altre bevande**: acqua, espresso, caffè lungo, cappuccino, tè, latte, succo e cola. Ognuna conta in parte per l'obiettivo (es. caffè 80%).
- **Caffeina**: contatore giornaliero con limite indicativo EFSA (400 mg, 200 mg in gravidanza o allattamento) e avviso quando ci si avvicina.
- **Acqua viva**: la schermata si riempie con onde in parallasse; a ogni sorso il livello sale con un leggero rimbalzo, salgono le bolle e il testo diventa bianco quando l'acqua lo sommerge.
- **Schermata Oggi**: l'acqua riempie lo sfondo man mano che bevi (all'apertura sale dal fondo con un piccolo rimbalzo); in alto la settimana con un cerchio per giorno, poi i bicchieri bevuti e il prossimo; sotto, su una lastra di vetro, si sceglie la bevanda e il contenitore.
- **Festa** a obiettivo raggiunto.
- **Promemoria a intervalli giusti**: l'obiettivo viene diviso in sorsi da circa 250 ml distribuiti tra sveglia e buonanotte (es. 2.550 ml → uno ogni 1 h 30 min). Il conto riparte dall'ultimo bicchiere e a obiettivo raggiunto si fermano. Sulla versione web arrivano solo con la pagina aperta.
- **Storico**: giorno (ciambella per bevanda, ora per ora e registro), settimana (provette d'acqua), mese (calendario che si riempie).
- **Serie e traguardi**: giorni consecutivi a obiettivo, 15 medaglie da sbloccare con notifica di festa (tra cui "Pausa caffè" e "Assaggiatore").
- **Widget**: su iPhone mostra il progresso e permette di aggiungere 150/250/500 ml direttamente dalla Home (anche ad app chiusa, poi si sincronizza); su Android mostra il progresso.

## Design

- **Liquid Glass**: su iOS 26 vetro nativo (`expo-glass-effect`) e tab bar di sistema; altrove una ricostruzione con sfocatura, riflessi e bordi luminosi.
- **Tipografia**: Outfit (geometrica, come il marchio) per titoli e numeri grandi; JetBrains Mono per le etichette.
- **Colori**: carta fredda, inchiostro quasi nero, l'azzurro del punto del marchio `#0A95FF`. I titoli finiscono con il punto azzurro.
- **Movimento** (`src/lib/motion.ts`): uscita morbida `cubic-bezier(0.23, 1, 0.32, 1)`, micro-interazioni elastiche `cubic-bezier(0.34, 1.9, 0.45, 1)`, loop ambientali lenti.

## Icona

Le icone (iPhone, Android, favicon, avvio) si generano con:

```
python3 scripts/make-icons.py
```

Se esiste `assets/logo.png` usa il logo originale; altrimenti ricostruisce il marchio "Sipp." con il font Outfit.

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
