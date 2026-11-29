# Sipp 💧

*Sipp* significa "sorso": un sorso alla volta verso il tuo obiettivo.

App per iOS e Android (Expo / React Native) che ti aiuta a bere abbastanza acqua ogni giorno.

## Funzioni
- Obiettivo calcolato dal peso (33 ml/kg) oppure personalizzato
- Aggiunta rapida: 150 / 250 / 330 / 500 ml o quantità libera
- Cerchio animato che si riempie d'acqua
- Serie di giorni consecutivi con obiettivo raggiunto 🔥
- Storico degli ultimi 7 giorni con statistiche
- Promemoria con notifiche ogni 1–4 ore tra sveglia e sonno
- Dati salvati sul telefono, nessun account

## Provarla sul telefono
1. Installa Node.js sul computer
2. `npm install`
3. `npx expo start`
4. Inquadra il QR code con l'app **Expo Go** (le notifiche richiedono una development build: `npx eas-cli@latest build --profile development`)

## Pubblicarla
- Identificativo dell'app: `com.lucsal2603.sipp` (in `app.json`)
- Nome suggerito sugli store: **Sipp – Promemoria Acqua** (il nome con le parole chiave aiuta a farsi trovare)
- `npx eas-cli@latest build` e poi `npx eas-cli@latest submit`
