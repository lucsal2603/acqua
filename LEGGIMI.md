# Sipp

*Sipp* significa "sorso". Water tracker minimalista, interattivo e leggermente gamificato per iOS e Android (Expo SDK 58 / React Native).

![Anteprima](anteprima.png)

Video dell'animazione: [`anteprima.mp4`](anteprima.mp4). Prova nel browser: https://lucsal2603.github.io/acqua/

## Funzionalità

- **Come bevi?** L'onboarding chiede se bevi col bicchiere, dalla bottiglia a piccoli sorsi, con la borraccia o un po' di tutto, e configura subito i tuoi contenitori (nome e capacità, una volta sola).
- **Obiettivo solo da fonti ufficiali**: valore di riferimento EFSA da bere (1,6 L donne, 2 L uomini, 1,8 L se preferisci non dirlo; gravidanza 1,85 L e allattamento 2,15 L), cioè l'80% dell'acqua totale EFSA (il resto arriva dal cibo, ESPEN). Niente formule per chilo né aggiunte inventate per sport e caldo: per quelli Sipp spiega come misurarsi (pesarsi prima e dopo, non perdere più del 2% del peso, ACSM). Il peso è facoltativo e serve solo a questo. Obiettivo sempre modificabile a mano. Fonti in [`docs/FONTI.md`](docs/FONTI.md).
- **Tre modi di registrare, niente millilitri da indovinare**:
  - *Oggetti rapidi*: sorso (stima, segnalata come tale), bicchiere, tazza, bottiglietta, bottiglia, borraccia; scegli quali vedere e quanto contengono.
  - *I tuoi contenitori*: dici quanto ne resta (trascinando l'acqua o con Piena, Tre quarti, Metà, Un quarto, Vuota) e Sipp calcola la differenza. "Ho finito la borraccia" in un tocco; riempirla non conta come bevuto; "Annulla" rimette tutto com'era.
  - *Riepilogo della sera*: "Aggiungi" quello che hai dimenticato oppure "Correggi il totale" scegliendo quanti bicchieri hai bevuto in tutto, con l'anteprima del risultato. Niente doppioni.
- **Notifiche con pulsanti**: "Ho bevuto un bicchiere" senza aprire l'app (Android; su iPhone apre Sipp un istante) e "Tra 15 minuti" (Android). Toni gentili, nessun senso di colpa, si fermano a obiettivo raggiunto. Il riepilogo serale si può disattivare.
- **Se non apri l'app**: un messaggio dopo 1, 2, 3, 7 e 14 giorni, mai più di uno al giorno. Si disattiva nel Profilo.
- **Collegamento rapido** `sipp://bevi` per Comandi Rapidi e Siri (vedi [`docs/NATIVO.md`](docs/NATIVO.md)).
- **Altre bevande**: caffè, tè, cola, succo e latte contano per intero (Maughan 2016: idratano come l'acqua). Caffeina con limiti EFSA.
- **Storico**: giorno, settimana e mese; aggiungi bevute dimenticate, modifica o elimina le voci; tendenze (media rispetto alla settimana prima, obiettivi raggiunti, giorno più costante, fascia oraria in cui bevi meno, quota di altre bevande).
- **Traguardi** che premiano la costanza, mai la quantità.
- **Backup**: esporta e ripristina un file con tutti i dati (Profilo). Migrazione automatica dai dati delle versioni precedenti.
- **Widget** Home e schermata di blocco (da verificare sul telefono).
- **Apple Watch**: notifiche al polso, una schermata con "5 su 7", prossimo bicchiere e "+ Bicchiere", sincronizzata con l'iPhone (da compilare e provare: [`docs/NATIVO.md`](docs/NATIVO.md)).
- **Sipp Plus** (1,99 € al mese o 19,99 € per sempre): tendenze di 30 e 90 giorni, contenitori senza limiti, esportazione CSV. Il resto è gratis, senza pubblicità. Acquisti con RevenueCat, da attivare negli store ([`docs/SIPP-PLUS.md`](docs/SIPP-PLUS.md)).
- **Accessibilità**: etichette per VoiceOver/TalkBack, livelli leggibili anche senza colori, cursori regolabili da lettore di schermo, Riduci movimento rispettato.

## Design

- **Liquid Glass**: su iOS 26 vetro nativo (`expo-glass-effect`) e tab bar di sistema; altrove una ricostruzione con sfocatura, riflessi e bordi luminosi.
- **Tipografia**: solo Outfit (geometrica, come il marchio), anche per le etichette.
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
targets/watch/      app per Apple Watch (SwiftUI)
modules/sipp-watch/ ponte iPhone ↔ Apple Watch (modulo Expo locale, Swift)
```

## Provarla

1. `npm install`
2. Anteprima veloce nel browser: `npx expo start --web`
3. Sul telefono servono widget e notifiche, quindi una **development build** (non Expo Go):
   `npx eas-cli@latest build --profile development --platform ios` (oppure `android`),
   poi `npx expo start`.

## Pubblicarla

Checklist completa in [`docs/PUBBLICAZIONE.md`](docs/PUBBLICAZIONE.md), bozza dell'informativa in [`docs/PRIVACY.md`](docs/PRIVACY.md), piano Sipp Plus (pronto, da attivare) in [`docs/SIPP-PLUS.md`](docs/SIPP-PLUS.md).
Identificativo: `com.lucsal2603.sipp`; dopo la prima pubblicazione non si può cambiare.
