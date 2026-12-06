# Pasta madre: calcolo dei rinfreschi

Foglio di calcolo (Excel e ODF) che risponde a una domanda precisa:

> *Quanta pasta madre devo mettere nel 1° rinfresco perché, dopo il 3°, ne abbia abbastanza per tutti gli impasti
> di oggi più la riserva per domani?*

Fa anche il calcolo inverso: da una quantità di pasta madre di partenza, quanta se ne potrà usare per impastare.

Pensato per chiunque faccia lievitati con la pasta madre (panettoni, colombe, pane…), la rinfreschi tre volte al giorno,
impasti con il risultato del terzo rinfresco e ne tenga una parte come riserva per ricominciare il giorno dopo.

---

## In breve

| | |
|---|---|
| **Per chi lo usa** | Leggi [GUIDA_USO.md](GUIDA_USO.md) |
| **Per chi lo modifica o lo rifà come sito o app** | Leggi [SPECIFICHE.md](SPECIFICHE.md) |
| **File da aprire** | [Pasta_Madre_Rinfreschi.xlsx](Pasta_Madre_Rinfreschi.xlsx) (Excel) oppure [Pasta_Madre_Rinfreschi.ods](Pasta_Madre_Rinfreschi.ods) (ONLYOFFICE, LibreOffice) |

## Cosa calcola

Rinfreschi (proporzioni modificabili nel foglio *Impostazioni*):

| Rinfresco | Pasta madre | Farina | Acqua | Cresce di |
|---|---|---|---|---|
| 1° | 100 | 90 | 35% della farina | ×2,215 |
| 2° | 100 | 90 | 40% della farina | ×2,26 |
| 3° | 100 | 90 | 40% della farina | ×2,26 |

In tutto la pasta madre si moltiplica per circa **11,31**. A ogni rinfresco si usa tutta la pasta ottenuta dal precedente.

```
obiettivo = ROUNDUP((somma impasti + riserva) × (1 + margine))
partenza  = ROUNDUP(obiettivo / 11,313334)
farina e acqua di ogni rinfresco arrotondate per eccesso al grammo
```

Esempio: 1.450 g di impasti, 300 g di riserva e margine 3% danno **160 g** di partenza.
Dopo il 3° rinfresco si hanno 1.816 g.

Formule complete, decisioni e casi di prova sono in [SPECIFICHE.md](SPECIFICHE.md).

## Fogli

1. **Rinfreschi**: impasti del giorno (fino a 12), riserva, margine, risultato, cosa pesare a ogni rinfresco, come dividere la pasta dopo il 3°
2. **Quanta ne avrò**: calcolo inverso
3. **Impostazioni**: farina e acqua di ogni rinfresco

Si compilano solo le caselle gialle; il resto è protetto (senza password).

## Struttura del progetto

```
.
├── Pasta_Madre_Rinfreschi.xlsx   # file per l'utente (Excel)
├── Pasta_Madre_Rinfreschi.ods    # file per l'utente (ODF)
├── GUIDA_USO.md                  # guida per chi usa il foglio
├── SPECIFICHE.md                 # regole, decisioni, casi di prova (fonte di verità)
├── genera_excel.py               # genera il .xlsx (layout e formule)
└── xlsx_to_ods.py                # converte il .xlsx in .ods
```

## Rigenerare i file

Servono Python 3 e due librerie:

```bash
python3 -m venv .venv
.venv/bin/pip install openpyxl formulas
.venv/bin/python genera_excel.py     # → Pasta_Madre_Rinfreschi.xlsx
.venv/bin/python xlsx_to_ods.py      # → Pasta_Madre_Rinfreschi.ods
```

Ogni modifica va fatta in `genera_excel.py`; poi si rigenera anche il `.ods`.

## Note tecniche

- **Nessun LibreOffice necessario.** `xlsx_to_ods.py` scrive direttamente il formato ODF: traduce le formule in
  OpenFormula (`of:=ROUNDUP([.C5]*[$Impostazioni.$C$5]/100;0)`), copia stili, celle unite, protezione,
  convalide e commenti, e inserisce i valori già calcolati con la libreria `formulas`.
  Attenzione: nelle **condizioni delle convalide** ODF gli argomenti vanno separati con la **virgola**
  (`cell-content-is-between(0,100000)`), non con `;` come nelle formule. Con `;` ONLYOFFICE legge male
  la condizione e rifiuta qualsiasi valore.
- **Il `.xlsx` non contiene valori calcolati** (openpyxl salva solo le formule). È attivo `fullCalcOnLoad`, quindi
  Excel e ONLYOFFICE ricalcolano tutto all'apertura. Le anteprime rapide (Quick Look, alcune app mobili) possono mostrare caselle vuote.
- **Verifica:** i calcoli sono controllati con la libreria `formulas` sui casi di prova di [SPECIFICHE.md](SPECIFICHE.md) §4.
  Il `.ods` è stato riletto con il convertitore di ONLYOFFICE:
  `/Applications/ONLYOFFICE.app/Contents/Resources/converter/x2t file.ods file.xlsx`.
- **Per chi porta il calcolo in JavaScript, Swift o simili:** usare `ceil(x - 1e-9)`, perché `160 × 0,9` in virgola
  mobile vale `144.00000000000003` (vedi SPECIFICHE §3.3).
