# Checklist per la pubblicazione su App Store e Google Play

**Nessuna pubblicazione avviene senza la tua autorizzazione esplicita.** Questa lista serve
a prepararla. Le caselle spuntate sono già pronte nel progetto.

## Identità dell'app
- [x] Nome: Sipp. Identificativo: `com.lucsal2603.sipp` (iOS e Android), schema `sipp://`
- [x] Icona (`assets/icon.png`, icona adattiva Android su bianco) e splash
- [ ] Verificare che il nome "Sipp" sia libero negli store e come marchio (EUIPO/UIBM)
- [x] Nome, sottotitolo, parole chiave, testo promozionale e descrizione: `store/TESTI.md`
- [ ] Descrizione breve per Android (80 caratteri) ed eventuale versione inglese
- [ ] Categoria: Salute e fitness

## Account e build
- [ ] Apple Developer Program (99 $/anno) e Google Play Console (25 $ una tantum)
- [ ] `npx eas-cli@latest login`, poi `npx eas-cli@latest init` per collegare il progetto
- [x] `eas.json` con profili development, preview (APK) e production (numero di build automatico)
- [ ] Build di produzione: `npx eas-cli@latest build --profile production --platform all`
- [ ] Invio: `npx eas-cli@latest submit` (solo dopo la tua approvazione)

## Test sui dispositivi (obbligatori prima dell'invio)
- [ ] iPhone piccolo (SE) e grande (Pro Max); un Android medio e uno recente
- [ ] Primo avvio, onboarding completo nei due percorsi (calcolo e obiettivo scelto a mano)
- [ ] Notifiche: permesso, promemoria all'ora giusta, tasto "Ho bevuto" ad app chiusa, "Tra 15 minuti" (Android)
- [ ] Widget Home e schermata di blocco, pulsante del widget
- [ ] Cambio giorno a mezzanotte con l'app aperta e in background
- [ ] Backup: esporta, cancella i dati, ripristina
- [ ] VoiceOver / TalkBack, testo grande (Dimensioni testo al massimo), Riduci movimento
- [ ] Modalità aereo (Sipp funziona tutto offline)

## Privacy e dati
- [x] Bozza privacy policy: `docs/PRIVACY.md`. Va pubblicata a un indirizzo web (anche GitHub Pages) e completata col contatto
- [ ] App Store Connect, "Privacy dell'app": dati sulle bevute **non raccolti** (restano sul dispositivo); con Sipp Plus attivo dichiarare **Acquisti, Cronologia acquisti**, usati per la funzionalità dell'app, non collegati all'identità, nessun tracciamento (RevenueCat)
- [ ] Google Play, "Sicurezza dei dati": nessun dato raccolto né condiviso; dati non cifrati in transito perché non trasmessi
- [ ] Google Play: questionario sui contenuti (PEGI 3), pubblico di destinazione (adulti; non rivolta ai bambini)
- [ ] Se arriva HealthKit / Health Connect: aggiornare policy e moduli (vedi `docs/NATIVO.md`)

## Requisiti per le app di salute
- [x] Nessuna diagnosi o promessa medica: l'obiettivo è presentato come stima per adulti sani, con le fonti (`docs/FONTI.md`)
- [x] Avviso per chi deve limitare i liquidi (onboarding e Profilo)
- [x] Obiettivo sempre modificabile a mano
- [x] Nessun premio per bere troppo; promemoria fermi a obiettivo raggiunto
- [ ] Consigliata una rilettura dei testi da parte di un medico o dietista

## Materiali per gli store
- [x] Screenshot iPhone 6,9" (`store/screenshot-1…5.png`, da rifare dall'iPhone prima dell'invio) e video di anteprima (`store/anteprima-app-store.mp4`); solo iPhone, niente iPad
- [ ] Screenshot Android telefono, immagine in evidenza 1024×500
- [ ] Testo alternativo e note per la revisione Apple (come provare le notifiche)
- [ ] URL di supporto e URL della privacy policy

## Sipp Plus (acquisti in app)
- [x] Schermata Plus con prezzo, rinnovo automatico, Ripristina acquisti, link Privacy e Termini
- [ ] Prodotti, entitlement e chiave RevenueCat: passaggi in `docs/SIPP-PLUS.md`
- [ ] Prova degli acquisti con un account Sandbox sul tuo iPhone
- [ ] Accordo "Paid Apps" firmato e dati bancari/fiscali inseriti in App Store Connect

## Apple Watch
- [ ] Prova su orologio vero via TestFlight (vedi `docs/NATIVO.md`)
- [ ] Screenshot per Apple Watch (obbligatori se l'app include l'app per l'orologio): si fanno dal simulatore o dall'orologio
- [ ] Icona dell'app per l'orologio (generata da `assets/icon.png`): controllare che stia bene nel cerchio

## Dopo l'uscita
- [ ] Aggiornamenti over-the-air per le correzioni JavaScript: `npx eas-cli@latest update`
- [ ] Raccogliere recensioni e segnalazioni (nessuna analitica è inclusa: decidere se e come, aggiornando la privacy)
