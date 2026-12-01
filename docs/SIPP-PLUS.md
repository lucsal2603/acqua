# Sipp Plus

Piano a pagamento, **già nel codice ma spento finché non configuri gli store**. Senza
configurazione l'app mostra la schermata Plus con i prezzi indicativi e il pulsante disattivato
("Gli acquisti non sono ancora attivi"): nessun pagamento finto.

## Cosa resta gratis (sempre)
Registrazione rapida e fino a **due** contenitori personali, obiettivo e promemoria, storico,
tendenze degli ultimi 7 giorni, serie e traguardi, riepilogo serale, backup e ripristino, widget.
Nessuna pubblicità.

## Cosa sblocca Plus (funzioni che esistono già)
| Funzione | Dove | Chiave in `src/lib/features.ts` |
|---|---|---|
| Tendenze di 30 e 90 giorni | Storico, sezione Tendenze | `insights-long` |
| Contenitori oltre il secondo (chi ne ha già di più li tiene) | Profilo, I tuoi contenitori | `containers-unlimited` |
| Esportazione dello storico in CSV | Profilo, I tuoi dati | `export-csv` |

Idee per il futuro (non promesse nell'app finché non esistono): Apple Salute, temi e icone alternative.

## Dove compare
- Una volta sola, dopo il **primo obiettivo raggiunto**: un piccolo invito sotto il "Ben fatto!",
  non a schermo intero (chi non ha ancora provato l'app difficilmente paga).
- Nel Profilo (scheda "Sipp Plus") e toccando una funzione col lucchetto.
Mai durante la registrazione iniziale, mai a sorpresa durante l'uso.

## Prezzi
| Prodotto | Prezzo | Tipo |
|---|---|---|
| `sipp_plus_mensile` | 1,99 € al mese | abbonamento auto-rinnovabile |
| `sipp_plus_sempre` | 19,99 € | acquisto non consumabile ("Per sempre") |

Apple trattiene il 15% se sei nel Small Business Program (meno di 1 milione di dollari l'anno;
va richiesto), altrimenti il 30%. RevenueCat è gratuito fino a 2.500 $ di ricavi mensili, poi 1%.

## Come attivarlo (passaggi reali, da fare tu)
1. **App Store Connect** (serve l'account Apple Developer):
   - Accordi, imposte e banche: firma l'accordo "Paid Apps" e inserisci conto e dati fiscali.
   - App Sipp, Abbonamenti: crea il gruppo "Sipp Plus" e l'abbonamento `sipp_plus_mensile` (1 mese, 1,99 €).
   - Acquisti in-app: crea il non consumabile `sipp_plus_sempre` (19,99 €).
   - Per ogni prodotto: nome, descrizione e uno screenshot della schermata Plus (lo chiede la revisione).
2. **RevenueCat** (https://app.revenuecat.com, gratuito):
   - Crea il progetto e l'app iOS con il bundle `com.lucsal2603.sipp`, collega la chiave App Store Connect (In-App Purchase Key).
   - Entitlement con identificativo **`plus`**, a cui associ i due prodotti.
   - Offering "default" (corrente) con i pacchetti **Monthly** (`sipp_plus_mensile`) e **Lifetime** (`sipp_plus_sempre`).
   - Copia la **chiave pubblica dell'SDK per Apple** (inizia con `appl_`).
3. **Chiave nell'app**: in `eas.json`, nel profilo di build, aggiungi
   `"env": { "EXPO_PUBLIC_REVENUECAT_IOS_KEY": "appl_..." }` (è una chiave pubblica, pensata per
   stare nell'app), oppure salvala come variabile d'ambiente su expo.dev.
4. **Prova**: build `preview` o `development` sul tuo iPhone, poi acquista con un account
   Sandbox (App Store Connect, Utenti e accessi, Tester sandbox). Gli acquisti Sandbox non costano nulla.
5. Solo dopo, build di produzione e invio in revisione (con la tua approvazione).

## Requisiti Apple già coperti nella schermata
- Prezzo, durata e rinnovo automatico spiegati prima dell'acquisto.
- "Ripristina acquisti".
- Link a Privacy e Termini d'uso (EULA standard di Apple).
- "Gestisci l'abbonamento" per chi è già Plus.
- Nessuna funzione promessa che non esiste.

## Codice
- `src/lib/purchases.ts`: RevenueCat (`react-native-purchases`); `purchases.web.ts` sul web non vende nulla.
- `src/lib/plus.tsx`: stato Plus, memorizzato anche offline.
- `src/app/plus.tsx`: la schermata.
- `src/lib/features.ts`: cosa è gratis e cosa è Plus.
