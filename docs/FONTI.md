# Fonti scientifiche di Sipp

Sipp mostra **stime per adulti sani**, non consigli medici. Ogni valore usato nell'app è
elencato qui con la sua fonte. Dove le linee guida non danno un numero, lo diciamo e
indichiamo che il valore è una stima di Sipp.

Ultima verifica: novembre 2026.

## Obiettivo giornaliero (`src/lib/goal.ts`)

| Valore | Usato in Sipp | Fonte |
|---|---|---|
| Acqua totale, donne | 2,0 L/die (bevande + cibo) | EFSA NDA Panel, *Scientific Opinion on Dietary Reference Values for water*, EFSA Journal 2010;8(3):1459. https://doi.org/10.2903/j.efsa.2010.1459 |
| Acqua totale, uomini | 2,5 L/die | come sopra |
| Quota dalle bevande | circa 80% → **1,6 L donne, 2,0 L uomini** (base di Sipp) | Volkert D et al., *ESPEN practical guideline: Clinical nutrition and hydration in geriatrics*, Clin Nutr 2022;41:958–989. https://doi.org/10.1016/j.clnu.2022.01.024 |
| Chi non indica il sesso | 1,8 L (media dei due valori) | scelta di Sipp, dichiarata nell'app |
| Se l'utente indica il peso (facoltativo) | **30 mL per kg**, limitato tra 1,5 e 3 L, al posto della base EFSA | **regola pratica, non una raccomandazione ufficiale**: è l'estremo prudente della "30–35 mL/kg" diffusa in ambito clinico, le cui origini sono poco documentate (Vivanti AP, Eur J Clin Nutr 2012;66:1282–9, https://doi.org/10.1038/ejcn.2012.157). L'app la presenta come stima |
| Gravidanza | +300 mL | EFSA 2010 |
| Allattamento | +700 mL | EFSA 2010 |
| Attività fisica | +0 / +0 / +250 / +500 mL | **stima di Sipp**: nessuna linea guida dà un valore fisso. ACSM: il fabbisogno è individuale (Sawka MN et al., Med Sci Sports Exerc 2007;39(2):377–90, https://doi.org/10.1249/mss.0b013e31802ca597) |
| Clima caldo | +250 mL | **stima di Sipp**: i valori EFSA valgono con clima e attività moderati; oltre, il fabbisogno aumenta in modo individuale |
| Arrotondamento | ai 50 mL | scelta di Sipp |

Note:
- I valori EFSA valgono con temperatura ambiente e attività fisica moderate.
- **Il peso è facoltativo.** Nessuna fonte autorevole sostiene una formula in mL/kg per gli
  adulti sani: l'unico uso ufficiale in mL/kg riguarda i liquidi endovenosi in ospedale
  (NICE CG174, https://www.nice.org.uk/guidance/cg174). Sipp chiede il peso su richiesta del
  progetto, usa il valore più prudente (30 mL/kg) con limiti di sicurezza e lo dichiara come stima;
  chi salta la domanda ottiene la base EFSA.
- L'obiettivo si può sempre impostare a mano (Profilo, oppure "Preferisco scegliere io" nell'onboarding).

## Quanto conta ogni bevanda (`src/lib/drinks.ts`)

Tutte le bevande contano **per intero** (fattore 1).

Maughan RJ et al., *A randomized trial to assess the potential of different beverages to
affect hydration status: development of a beverage hydration index*, Am J Clin Nutr
2016;103(3):717–23. https://doi.org/10.3945/ajcn.115.114769

- Cola, cola light, tè caldo e freddo, caffè, birra lager, succo d'arancia, acqua frizzante e
  bevanda sportiva: urine a 4 ore **non diverse** dall'acqua.
- Latte intero e scremato e soluzione reidratante: **più** idratanti dell'acqua. Sipp li conta
  comunque come l'acqua, per prudenza.
- Limiti: 72 uomini, effetto a breve termine.

Le versioni precedenti di Sipp contavano caffè e tè all'80–90%: era una penalità senza fonte, rimossa.

## Caffeina (`src/lib/drinks.ts`)

Limiti — EFSA NDA Panel, *Scientific Opinion on the safety of caffeine*, EFSA Journal
2015;13(5):4102, https://doi.org/10.2903/j.efsa.2015.4102 — e pagina tematica
https://www.efsa.europa.eu/en/topics/topic/caffeine

| | Valore |
|---|---|
| Adulti sani, al giorno | fino a 400 mg |
| Dose singola | fino a 200 mg |
| Vicino al sonno | già 100 mg possono disturbarlo |
| Gravidanza | fino a 200 mg al giorno |
| Allattamento | fino a 200 mg |

Contenuto per porzione (valori indicativi EFSA, "EFSA explains: Caffeine", 2015):

| Bevanda in Sipp | Valore usato | Riferimento |
|---|---|---|
| Espresso (tazzina) | 80 mg | EFSA: espresso 80 mg. La caffeina dipende dal caffè macinato, non dall'acqua: una tazzina italiana è una dose. |
| Doppio | 160 mg | due dosi |
| Caffè lungo / filtro | 90 mg per 200 mL | EFSA: caffè filtro 200 mL, 90 mg |
| Cappuccino | 80 mg per tazza | si prepara con un espresso (Crozier 2012): **stima** |
| Tè | 50 mg per 220 mL | EFSA: tè nero 220 mL, 50 mg |
| Cola | 40 mg per 355 mL | EFSA; NHS: lattina 40 mg (https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/) |

Variabilità: tra 20 espressi commerciali la caffeina variava di sei volte (Crozier TW et al.,
Food Funct 2012;3:30–3, https://doi.org/10.1039/c1fo10240k). Per questo l'app parla sempre di stime.

## Quantità degli oggetti rapidi

Bicchiere 250 mL, tazza 250 mL, bottiglietta 500 mL, bottiglia 1 L, borraccia 750 mL: misure
commerciali comuni, modificabili nel Profilo. Il **sorso (30 mL)** è una stima dichiarata
nell'app: la quantità di un sorso varia molto da persona a persona.

## Quando i liquidi vanno limitati

Sipp mostra questo avviso nell'onboarding e nel Profilo:

> Se hai scompenso cardiaco, una malattia renale avanzata o sei in dialisi, hai l'iponatriemia,
> o il medico ti ha indicato un limite di liquidi, segui le sue indicazioni: gli obiettivi di
> Sipp non valgono per te.

Fonti:
- Scompenso cardiaco: restrizione a 1,5–2 L/die solo in pazienti selezionati. Mullens W et al.,
  consensus HFA/ESC, Eur J Heart Fail 2024;26:730–41. https://doi.org/10.1002/ejhf.3244
- Insufficienza renale o cardiaca, anziani fragili: volumi più bassi (NICE CG174, rac. 1.4.3).
- Iponatriemia: Spasovski G et al., linea guida europea, Eur J Endocrinol 2014;170:G1–47.
  https://doi.org/10.1530/EJE-13-1020 (raccomandazione sulla restrizione non verificata nel testo integrale).

## Cosa Sipp non premia

I traguardi premiano la costanza, mai la quantità: nessun premio per superare di molto
l'obiettivo o per bere grandi volumi in poco tempo. I promemoria si fermano quando
l'obiettivo è raggiunto e non usano toni colpevolizzanti.

## Limiti di questa verifica

I testi integrali dei pareri EFSA (Wiley) e della position stand ACSM non erano accessibili:
i valori sono stati confermati da abstract, comunicati e pagine ufficiali EFSA. Prima di una
pubblicazione con indicazioni sanitarie è consigliata una revisione da parte di un medico o
di un dietista.
