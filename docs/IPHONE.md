# Installare Sipp sul tuo iPhone

Così hai l'app vera, con icona sulla Home, notifiche che arrivano anche ad app chiusa,
il pulsante "Ho bevuto un bicchiere" e i widget. Non passa dall'App Store e nessuno
oltre a te può scaricarla.

## Cosa serve (una volta sola)
1. **Account Apple Developer** (99 € all'anno): https://developer.apple.com/programs/enroll/
   Senza account a pagamento Apple non permette di installare app fuori dall'App Store.
   L'attivazione può richiedere da qualche ora a 2 giorni.
2. **Account Expo** gratuito: https://expo.dev/signup
3. Un computer (Windows, Mac o Linux) con **Node.js** installato: https://nodejs.org (versione LTS).
   La compilazione avviene nel cloud di Expo: non serve un Mac né Xcode.

## Passaggi
Apri il Terminale (su Windows: PowerShell) ed esegui un comando alla volta.

1. Scarica il progetto:
   ```bash
   git clone https://github.com/lucsal2603/acqua.git
   ```
   (senza git: su GitHub, pulsante Code, poi Download ZIP, ed estrai la cartella)
2. Entra nella cartella e installa:
   ```bash
   cd acqua
   npm install
   ```
3. Accedi a Expo:
   ```bash
   npx eas-cli@latest login
   ```
4. Registra il tuo iPhone (mostra un codice QR: inquadralo con la fotocamera dell'iPhone,
   installa il profilo che si apre e confermalo in Impostazioni):
   ```bash
   npx eas-cli@latest device:create
   ```
5. Avvia la compilazione:
   ```bash
   npx eas-cli@latest build --profile preview --platform ios
   ```
   Alla prima volta ti chiede di collegare il progetto (rispondi Sì) e di accedere con il
   tuo Apple ID: lascia che Expo generi certificati e profili (rispondi Sì a tutto).
   La build dura circa 15–25 minuti.
6. Alla fine compare un link e un QR: aprilo **dall'iPhone** e tocca Installa.
7. Su iPhone, la prima volta: Impostazioni, Privacy e sicurezza, **Modalità sviluppatore**,
   attivala e riavvia il telefono (richiesta da iOS 16 in poi per le app installate così).

## Aggiornamenti
Quando cambio qualcosa nell'app, ripeti il passo 5 (dopo `git pull` nella cartella) e
reinstalla dal nuovo link. I tuoi dati restano.

## Se qualcosa va storto
- "Device not registered" o l'app non si installa: con un account Apple appena attivato
  Apple può impiegare 24–72 ore a registrare il dispositivo; poi ripeti il passo 5.
- Non arrivano le notifiche: Impostazioni, Notifiche, Sipp, attiva "Consenti notifiche".
- Widget: tieni premuto sulla Home, tocca Modifica, poi Aggiungi widget e cerca Sipp.
