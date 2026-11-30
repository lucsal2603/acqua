# Sipp Plus: architettura per il futuro (non attiva)

Oggi Sipp è **completamente gratuito**: nessun paywall, nessun acquisto, nessuna pubblicità.
Questo documento descrive come si potrà introdurre un piano a pagamento senza peggiorare
l'esperienza di chi usa la versione gratuita.

## Principi
- Tutto ciò che serve per bere meglio resta gratis per sempre (elenco in `src/lib/features.ts`, `ALWAYS_FREE`).
- Plus aggiunge comodità e approfondimenti, non toglie nulla a chi non paga.
- Niente pubblicità, niente richieste insistenti: al massimo una scheda "Scopri Plus" nel Profilo.
- Nessun prezzo nascosto: prova gratuita chiara, disdetta dalle impostazioni dello store.

## Ipotesi di prezzo
| Piano | Prezzo | Note |
|---|---|---|
| Plus mensile | 1,99 €/mese | |
| Plus a vita | 19,99 € una tantum | conviene dopo circa 10 mesi |

## Funzioni candidate a Plus
| Funzione | Chiave in `features.ts` |
|---|---|
| Più di due contenitori personali | `containers-multiple` |
| Tendenze su più mesi e analisi delle fasce orarie | `insights-advanced` |
| Temi e icone dell'app alternative | `themes` |
| Sincronizzazione con Apple Salute / Health Connect | `health-sync` |
| Esportazione in CSV (il backup JSON resta gratuito) | `export-csv` |

## Come si attiverà (quando lo deciderai)
1. Creare i prodotti in App Store Connect e Google Play Console (abbonamento mensile + acquisto non consumabile "a vita").
2. Integrare un SDK di acquisti (consigliato RevenueCat `react-native-purchases`, compatibile con le development build di Expo) e una schermata di acquisto.
3. Collegare `hasPlus()` allo stato dell'acquisto e `canUse()` alle chiavi sopra.
4. Aggiungere "Ripristina acquisti" nel Profilo (obbligatorio per Apple).
5. Aggiornare privacy policy e schede degli store (gli acquisti sono gestiti dagli store, Sipp non vede dati di pagamento).

Nulla di questo è implementato: non ci sono pagamenti, credenziali o prodotti configurati.
