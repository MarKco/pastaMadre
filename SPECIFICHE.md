# Pasta madre – calcolo rinfreschi · Specifiche

Documento di riferimento per rifare **lo stesso identico strumento** in un altro formato (sito, app, Google Fogli…).
Contiene tutte le regole di calcolo, le decisioni prese e i casi di prova con i risultati attesi.

Stato al 2026-12-06: versione 1 (Excel `.xlsx` + LibreOffice/ONLYOFFICE `.ods`).

---

## 1. A cosa serve

È pensato per chi fa molti lievitati, anche complessi (panettoni, colombe, pane), e rinfresca la pasta madre **3 volte**
al giorno. Con il risultato del 3° rinfresco:

- si impasta (uno o più impasti diversi, ognuno richiede X g di pasta madre);
- si tiene da parte una **riserva** a temperatura ambiente, che il giorno dopo diventa la pasta madre di partenza.

**Domanda a cui risponde lo strumento:** *quanta pasta madre devo mettere nel 1° rinfresco perché al 3° ne abbia
abbastanza per tutti gli impasti più la riserva per domani?*

Risponde anche alla domanda inversa: *ho X g di pasta madre: quanta ne avrò dopo i 3 rinfreschi e quanta potrò usare
per impastare?*

Chi lo usa non è necessariamente pratico di fogli di calcolo: l'interfaccia dev'essere semplicissima, tutta in italiano.

---

## 2. Decisioni di progetto

| # | Domanda | Decisione |
|---|---------|-----------|
| 1 | "100 g pasta madre + 90 g farina" è una proporzione? Tutta la pasta ottenuta va nel rinfresco successivo? | **Sì, proporzione.** Ad ogni rinfresco si usa **tutta** la pasta madre ottenuta dal precedente, nessuno scarto. |
| 2 | Da dove si prende la riserva? | **Dal risultato del 3° rinfresco** (dopo la lievitazione). Il giorno dopo si riparte con quella riserva. |
| 3 | Margine di sicurezza per perdite (pasta in ciotola, cali)? | **Sì, 3% di default**, modificabile (anche 0%). |
| 4 | Un solo impasto o più? | **Più impasti diversi** nello stesso giorno → lista di impasti (nome + grammi), si sommano. Excel: 12 righe. |
| 5 | Percentuali / numero rinfreschi fissi? | **3 rinfreschi**, 35% / 40% / 40% di acqua. Lasciati comunque modificabili in un foglio "Impostazioni" (solo percentuali e farina, non il numero di rinfreschi). |
| 6 | Arrotondamento | **Al grammo.** Scelta tecnica: **per eccesso** (vedi §3.3). |
| 7 | Calcolo inverso utile? | **Sì** (foglio "Quanta ne avrò"). |
| 8 | Programma | **Excel da computer** per ora, più una versione **.ods** (LibreOffice / ONLYOFFICE). Il `.ods` si genera senza LibreOffice installato (vedi §6). |
| 9 | Diario giornaliero (orari, temperature)? | **No, non serve.** |

Altre scelte (cambiabili):

- Campo facoltativo "Pasta madre che ho adesso (riserva di ieri)": se compilato, lo strumento dice se basta o quanta ne manca.
- Frase informativa: "con la riserva di X g domani potrai impastare al massimo circa Y g".
- Riga di esempio precompilata: "Esempio: panettone" 1.450 g (un caso tipico), riserva 300 g.
- Caselle da compilare in **giallo con testo blu**, tutto il resto bloccato (protezione foglio **senza password**).

---

## 3. Regole di calcolo

### 3.1 Parametri (modificabili, foglio "Impostazioni")

| Rinfresco | Farina ogni 100 g di pasta madre | Acqua (% sulla farina) |
|---|---|---|
| 1° | 90 g | 35% |
| 2° | 90 g | 40% |
| 3° | 90 g | 40% |

Moltiplicatore di un rinfresco: `m_i = 1 + (farina_i / 100) × (1 + acqua_i)`

- 1°: 1 + 0,9 × 1,35 = **2,215**
- 2° e 3°: 1 + 0,9 × 1,40 = **2,26**
- Totale `M = m1 × m2 × m3` = **11,313334**

### 3.2 Calcolo diretto (foglio "Rinfreschi")

Input:
- `impasti[]`: lista di grammi di pasta madre (vuoti = 0)
- `riserva` (g), default 300
- `margine` (frazione), default 0,03
- `ho_adesso` (g), facoltativo

```
totale_impasti = somma(impasti)
obiettivo      = ROUNDUP( (totale_impasti + riserva) × (1 + margine) )     // pasta da avere dopo il 3°
partenza       = ROUNDUP( obiettivo / M )                                  // DA RINFRESCARE AL 1°

pm[1] = partenza
per i = 1..3:
    farina[i] = ROUNDUP( pm[i] × farina_i / 100 )
    acqua[i]  = ROUNDUP( farina[i] × acqua_i )          // % calcolata sulla farina ARROTONDATA
    tot[i]    = pm[i] + farina[i] + acqua[i]
    pm[i+1]   = tot[i]

ottenuto = tot[3]
avanzo   = ottenuto − totale_impasti − riserva          // include il margine
```

Controllo facoltativo:
- `ho_adesso` vuoto → messaggio "(Se scrivi quanta pasta madre hai adesso, qui ti dico se basta.)"
- `ho_adesso ≥ partenza` → "OK, basta! Avanzano {ho_adesso − partenza} g che non servono."
- altrimenti → "ATTENZIONE: non basta, mancano {partenza − ho_adesso} g. Riduci gli impasti o la riserva."

Frase informativa (capacità di domani):
```
max_domani = MAX(0, ROUNDDOWN( riserva × M / (1 + margine) − riserva ))
"Con la riserva di {riserva} g, domani potrai impastare al massimo circa {max_domani} g di pasta madre
 (tenendo di nuovo la stessa riserva). Se domani ti serve di più, aumenta la riserva."
```
È un valore approssimato (ignora gli arrotondamenti), per questo "circa".

### 3.3 Perché si arrotonda per eccesso

Arrotondando per eccesso partenza, farina e acqua, la pasta ottenuta al 3° rinfresco è **sempre ≥ obiettivo**.
Con l'arrotondamento normale potrebbe mancare qualche grammo. La differenza rispetto al valore esatto è al massimo
qualche grammo, che finisce nell'avanzo.

**Attenzione per chi riscrive in JavaScript/Python/Swift:** `160 × 0,9` in virgola mobile vale `144.00000000000003`
e un `ceil()` ingenuo darebbe 145. Excel/LibreOffice arrotondano prima a 15 cifre significative, quindi danno 144.
Usare `ceil(x − 1e-9)`, oppure arrotondare `x` a 9 decimali prima del `ceil`.

### 3.4 Calcolo inverso (foglio "Quanta ne avrò")

Input: `partenza` (g, default 158), `riserva` (default 300), `margine` (default 3%).

```
stessa catena dei 3 rinfreschi a partire da `partenza`  → ottenuto = tot[3]
disponibile_impasti = MAX(0, ROUNDDOWN( ottenuto / (1 + margine) − riserva ))
avanzo              = ottenuto − riserva − disponibile_impasti
se ottenuto / (1 + margine) < riserva → "ATTENZIONE: non basta nemmeno per la riserva di domani."
```

La formula è l'inverso di quella diretta: `obiettivo = (impasti + riserva) × (1 + margine)`.

---

## 4. Casi di prova (risultati attesi)

Parametri di default (90 g, 35/40/40%). Ogni riga del rinfresco è `pasta madre / farina / acqua → totale`.

| Caso | Impasti | Riserva | Margine | Obiettivo | **Partenza** | 1° | 2° | 3° | Avanzo |
|---|---|---|---|---|---|---|---|---|---|
| A (esempio tipico) | 1450 | 300 | 3% | 1803 | **160** | 160/144/51 → 355 | 355/320/128 → 803 | 803/723/290 → 1816 | 66 |
| B | 1490 | 300 | 3% | 1844 | **163** | 163/147/52 → 362 | 362/326/131 → 819 | 819/738/296 → 1853 | 63 |
| C (3 impasti: 1450+600+350) | 2400 | 250 | 3% | 2730 | **242** | 242/218/77 → 537 | 537/484/194 → 1215 | 1215/1094/438 → 2747 | 97 |
| D (solo riserva) | 0 | 300 | 3% | 309 | **28** | 28/26/10 → 64 | 64/58/24 → 146 | 146/132/53 → 331 | 31 |
| E (senza margine) | 1450 | 300 | 0% | 1750 | **155** | 155/140/49 → 344 | 344/310/124 → 778 | 778/701/281 → 1760 | 10 |

Calcolo inverso:

| Partenza | Riserva | Margine | 1° | 2° | 3° | **Disponibile impasti** | Avanzo |
|---|---|---|---|---|---|---|---|
| 158 | 300 | 3% | 158/143/51 → 352 | 352/317/127 → 796 | 796/717/287 → 1800 | **1447** | 53 |

Capacità di domani con riserva 300 g e margine 3%: **2995 g**.

---

## 5. Interfaccia (com'è fatta la versione Excel)

Tre fogli, nell'ordine:

1. **Rinfreschi** (principale)
   1. *Impasti di oggi*: 12 righe "Impasto" (testo) + "Pasta madre (g)" → Totale
   2. *Riserva e sicurezza*: riserva (300 g), margine (3%), pasta che ho adesso (facoltativo)
   3. *Risultato*: obiettivo al 3°, **PASTA MADRE DA RINFRESCARE AL 1° RINFRESCO** (grande, evidenziato), messaggio di controllo
   4. *I tre rinfreschi: cosa pesare*: tabella Rinfresco | Pasta madre | Farina | Acqua | Acqua % | Totale ottenuto
   5. *Dopo il 3° rinfresco: dividi così*: per gli impasti / riserva per domani / avanzo di sicurezza / totale
   6. Frase sulla capacità di domani
2. **Quanta ne avrò** (calcolo inverso): input → tabella rinfreschi → risultato con "PASTA MADRE DISPONIBILE PER GLI IMPASTI"
3. **Impostazioni**: tabella dei parametri (§3.1) + moltiplicatori + spiegazione

Stile: font Arial; titoli marrone `#7A4A12`; barre di sezione `#A0692B` con testo bianco; intestazioni `#F3E3CC`;
caselle da compilare sfondo `#FFF2A8` testo blu `#0000FF`; risultato principale sfondo `#FBE9D0`; griglia nascosta.
Grammi formattati `1.234 g`, percentuali `35%`.

Validazione input: grammi tra 0 e 100.000; percentuali tra 0% e 100%.

Indicazioni per un'eventuale app o sito:
- mantenere un'unica schermata principale (impasti → risultato grande → tabella da pesare);
- lista impasti dinamica (aggiungi/rimuovi) al posto delle 12 righe fisse;
- i valori dei parametri e l'ultima riserva usata possono essere ricordati tra una sessione e l'altra.

---

## 6. File del progetto

| File | Cosa è |
|---|---|
| `Pasta_Madre_Rinfreschi.xlsx` | File Excel per l'utente |
| `Pasta_Madre_Rinfreschi.ods` | Stesso file in formato ODF (LibreOffice, ONLYOFFICE) |
| `genera_excel.py` | Genera il `.xlsx` (openpyxl). **Fonte di verità del layout** |
| `xlsx_to_ods.py` | Converte il `.xlsx` in `.ods` scrivendo direttamente l'ODF (nessun LibreOffice necessario). Traduce le formule in OpenFormula e inserisce i valori pre-calcolati con la libreria `formulas` |
| `SPECIFICHE.md` | Questo documento |
| `README.md` | Panoramica del progetto, come rigenerare i file |
| `GUIDA_USO.md` | Guida passo passo per l'utente finale (linguaggio semplice). Da aggiornare se cambia il layout |

Rigenerare:
```bash
python3 -m venv .venv && .venv/bin/pip install openpyxl formulas
.venv/bin/python genera_excel.py && .venv/bin/python xlsx_to_ods.py
```

Verifiche fatte sulla v1:
- formule calcolate con la libreria `formulas`: tutti i casi di §4 tornano;
- il `.ods` è stato riconvertito in `.xlsx` con il convertitore di ONLYOFFICE (`/Applications/ONLYOFFICE.app/Contents/Resources/converter/x2t`):
  formule, valori, protezione e convalide sono rimasti intatti;
- il `.xlsx` ha `fullCalcOnLoad` attivo: Excel/ONLYOFFICE ricalcolano tutto all'apertura (openpyxl non salva i valori calcolati).
