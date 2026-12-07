# Pasta madre – calcolo rinfreschi · Specifiche

Documento di riferimento per rifare **lo stesso identico strumento** in un altro formato (sito, app, Google Fogli…).
Contiene tutte le regole di calcolo, le decisioni prese e i casi di prova con i risultati attesi.

Stato al 2026-12-07: foglio di calcolo v1 (Excel `.xlsx` + LibreOffice/ONLYOFFICE `.ods`) e sito v1 (§7).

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

## 5. Interfaccia del foglio di calcolo

Tre fogli, nell'ordine:

1. **Rinfreschi** (principale)
   1. *Impasti di oggi*: 12 righe "Impasto" (testo) + "Pasta madre (g)" → Totale
   2. *Riserva e sicurezza*: riserva (300 g), margine (3%), pasta che ho adesso (facoltativo)
   3. *Risultato*: obiettivo al 3°, **PASTA MADRE DA RINFRESCARE AL 1° RINFRESCO** (grande, evidenziato), messaggio di controllo
   4. *I tre rinfreschi: cosa pesare*: tabella Rinfresco | Prendi | Togli: scarto | Rinfresca | Farina | Acqua | Totale ottenuto
   5. *Dopo il 3° rinfresco: dividi così*: per gli impasti / riserva per domani / avanzo di sicurezza / totale
   6. Frase sulla capacità di domani
2. **Quanta ne avrò** (calcolo inverso): input → tabella rinfreschi → risultato con "PASTA MADRE DISPONIBILE PER GLI IMPASTI"
3. **Impostazioni**: tabella dei parametri (§3.1, più lo scarto di §7.7) + moltiplicatori + spiegazione
4. **Calcoli** (nascosto): candidati per la pasta madre di partenza con lo scarto

La guida per chi usa il foglio è in `GUIDA.md` (parte 2), da aggiornare se cambia il layout.

Stile: font Arial; titoli marrone `#7A4A12`; barre di sezione `#A0692B` con testo bianco; intestazioni `#F3E3CC`;
caselle da compilare sfondo `#FFF2A8` testo blu `#0000FF`; risultato principale sfondo `#FBE9D0`; griglia nascosta.
Grammi formattati `1.234 g`, percentuali `35%`.

Validazione input: grammi tra 0 e 100.000; percentuali tra 0% e 100%.

Indicazioni per un'eventuale app o sito:
- mantenere un'unica schermata principale (impasti → risultato grande → tabella da pesare);
- lista impasti dinamica (aggiungi/rimuovi) al posto delle 12 righe fisse;
- i valori dei parametri e l'ultima riserva usata possono essere ricordati tra una sessione e l'altra.

---

## 6. File del foglio di calcolo (cartella `foglio-di-calcolo/`)

| File | Cosa è |
|---|---|
| `Pasta_Madre_Rinfreschi.xlsx` | File Excel per l'utente |
| `Pasta_Madre_Rinfreschi.ods` | Stesso file in formato ODF (LibreOffice, ONLYOFFICE) |
| `genera_excel.py` | Genera il `.xlsx` (openpyxl). **Fonte di verità del layout** |
| `xlsx_to_ods.py` | Converte il `.xlsx` in `.ods` scrivendo direttamente l'ODF (nessun LibreOffice necessario). Traduce le formule in OpenFormula e inserisce i valori pre-calcolati con la libreria `formulas` |


Rigenerare (dalla cartella `foglio-di-calcolo/`):
```bash
python3 -m venv .venv && .venv/bin/pip install openpyxl formulas
.venv/bin/python genera_excel.py && .venv/bin/python xlsx_to_ods.py
```

Verifiche fatte sulla v1:
- formule calcolate con la libreria `formulas`: tutti i casi di §4 tornano;
- il `.ods` è stato riconvertito in `.xlsx` con il convertitore di ONLYOFFICE (`/Applications/ONLYOFFICE.app/Contents/Resources/converter/x2t`):
  formule, valori, protezione e convalide sono rimasti intatti;
- il `.xlsx` ha `fullCalcOnLoad` attivo: Excel/ONLYOFFICE ricalcolano tutto all'apertura (openpyxl non salva i valori calcolati).

---

## 7. Il sito (v1, 2026-12-07)

Stesse regole di §3, generalizzate a **1–5 rinfreschi**. Motore in `src/lib/calcolo.ts`, testato con tutti i casi di §4
(`tests/calcolo.test.ts`). Il testo "dopo il 3° rinfresco" diventa "dopo l'ultimo rinfresco".

### 7.1 Decisioni

| # | Tema | Decisione |
|---|---|---|
| 1 | Hosting | GitHub Pages, `https://markco.github.io/pastaMadre/`. Router con `#` (HashRouter), perché Pages non ha riscritture degli URL |
| 2 | Dati | Firebase, **progetto dedicato** (non condiviso con altri progetti: quota gratuita, utenti e regole separati). Firestore in `eur3` |
| 3 | Accesso | Email + password (con recupero password) **e** "Accedi con Google" |
| 4 | Storico | **Una scheda per giorno** (data locale `AAAA-MM-GG`), **salvataggio automatico** mentre si scrive (700 ms dopo l'ultima modifica, subito se si chiude la pagina). Dallo storico: vedere, "Rifai uguale oggi" (sostituisce la giornata di oggi, con conferma), eliminare. Una giornata si crea su Firestore solo alla prima modifica |
| 5 | Riserva concatenata | Una giornata nuova compila "ho adesso" con la **riserva dell'ultima giornata salvata** e lo segnala ("È la riserva tenuta ieri"). Se l'utente modifica il campo, la segnalazione sparisce |
| 6 | Impasti preferiti | Nome + grammi; in "Oggi" sono pulsanti che aggiungono l'impasto; si salvano anche con la stella accanto a un impasto |
| 7 | Impostazioni per utente | Numero di rinfreschi (1–5), farina e acqua di ognuno, riserva e margine di partenza. "Oggi" segue sempre le impostazioni attuali; ogni giornata salva una copia dei parametri usati, quindi lo storico non cambia se cambiano le impostazioni. Un rinfresco aggiunto parte da 90 g e 40% |
| 8 | Extra | Modalità cucina (un rinfresco per schermata, "Fatto" salvato nella giornata, wake lock dello schermo), PWA installabile e offline, download `.xlsx`/`.ods`, tema automatico/chiaro/scuro (preferenza del dispositivo, in `localStorage`) |
| 9 | Calcolo inverso | Valori salvati sul dispositivo (`localStorage`, per utente), non su Firestore |
| 10 | Privacy | Pagina `/privacy` con email di contatto (da variabile d'ambiente); "Elimina account" cancella giornate, preferiti, impostazioni e poi l'account (chiede di riconfermare l'identità se l'accesso non è recente) |
| 11 | Lingua | Solo italiano. Numeri sempre con il punto delle migliaia (`1.816 g`, come nel foglio di calcolo: di base l'italiano non lo mette sotto i 10.000) |
| 12 | Configurazione | Mai nel repository: `.env.local` in locale, secret di GitHub Actions in produzione |

### 7.2 Modello dei dati (Firestore)

```
utenti/{uid}                         { rinfreschi: [{farina, acqua}], riserva, margine, aggiornato }
utenti/{uid}/giornate/{AAAA-MM-GG}   { data, impasti: [{id, nome, grammi}], riserva, margine,
                                       hoAdesso (num|null), hoAdessoDaGiornata (data|null),
                                       parametri: [{farina, acqua}], fatti: [bool],
                                       riepilogo: {partenza, totaleImpasti, ottenuto, numeroImpasti}, aggiornato }
utenti/{uid}/preferiti/{id}          { nome, grammi, aggiornato }
```
`acqua` e `margine` sono frazioni (0,35 = 35%). Regole (`firestore.rules`): ogni utente legge e scrive solo sotto
`utenti/{suo uid}`; campi ammessi elencati; grammi 0–100.000, frazioni 0–1, 1–5 rinfreschi, al massimo 50 impasti;
tutto il resto è chiuso. Test sull'emulatore: `tests/regole/`.

### 7.3 Schermate

1. **Accedi**: presentazione + accesso / registrazione / recupero password.
2. **Oggi**: impasti (con preferiti e stella), riserva e margine, "ho adesso"; risultato grande "Da rinfrescare al 1°
   rinfresco", controllo basta/non basta, "Cosa pesare" (un riquadro per rinfresco), "Dopo l'ultimo rinfresco" (barra e
   divisione) e capacità di domani.
3. **Modalità cucina**: un passo per rinfresco + passo finale "Dividi".
4. **Al contrario**, **Storico** (elenco + dettaglio giornata), **Preferiti**, **Impostazioni**, **Privacy**, **Come funziona**.

Navigazione: barra in alto su computer, barra in basso su telefono (Oggi, Al contrario, Storico, Impostazioni). Stato del
salvataggio sempre visibile: "Salvato", "Salvataggio…", "Senza rete: salvato qui", "Non salvato".

### 7.4 Sicurezza del progetto Firebase

- Domini autorizzati per l'accesso: `localhost`, i domini Firebase del progetto e `markco.github.io`.
- Chiave API limitata (referrer) agli stessi domini.
- App Check con reCAPTCHA v3: già previsto nel codice; si attiva impostando il secret `VITE_RECAPTCHA_SITE_KEY` e
  registrando il sito in Firebase App Check.
- Nessuna fatturazione sul progetto: oltre le quote gratuite il servizio si ferma, non addebita.

### 7.5 Tema "salvia" (scelto il 2026-12-07)

Colori naturali e pastello. Chiaro: sfondo `#f6f5ef`, superfici bianche, testo `#26302a`, salvia `#6f9a7e` / scuro
`#3f6b50` / tenue `#e3eee3`, accento terracotta `#e09a7b` (stelle dei preferiti, riserva). Scuro: sfondo `#121815`,
superfici `#1b2420`, salvia chiara `#8fbf9f`. Titoli in Fraunces, testo in Nunito Sans. Icona: barattolo con pasta madre
che sborda ed elastico terracotta su fondo salvia. Screenshot aggiornati in `docs/screenshot/` (rigenerati con lo script
di prova sugli emulatori).

### 7.6 Limiti e sicurezza (2026-12-07)

- **Posti limitati**: per scrivere serve `iscritti/{uid}`; le regole permettono al massimo `config/limiti.maxUtenti`
  posti (oggi **10**) con il contatore `contatori/utenti.n`, aggiornato nello stesso batch. Al primo accesso il sito
  occupa un posto (`assicuraIscrizione`); se non c'è posto cancella l'account appena creato e mostra "iscrizioni chiuse".
  Eliminare l'account libera il posto. Per aprire a più persone: cambiare `maxUtenti` dalla console Firestore.
- **Limite giornaliero**: ogni scrittura (giornata, preferito, impostazioni) avanza `utenti/{uid}.uso {giorno, n}`
  nello stesso batch; al massimo `config/limiti.maxScrittureGiorno` (oggi **300**) al giorno UTC. Le giornate si
  scrivono solo per date entro ±2 giorni da oggi. Le cancellazioni non contano. Le **letture non si possono limitare**
  con le regole: contro gli abusi in lettura servirà App Check.
- "Esci" ed "Elimina account" svuotano la cache di Firestore (IndexedDB) e i dati del sito nel browser.
- Content-Security-Policy in un `<meta>` aggiunto alla build di produzione (plugin in `vite.config.ts`).
- `localhost` tolto da domini autorizzati e chiave API: in locale si sviluppa con gli emulatori
  (`npm run emulatori`, `npm run emulatori:dati`, `npm run dev:emulatori`).
- Dependabot attivo. Avvisi accettati: `@grpc/grpc-js` (dentro Firebase, usato solo in Node) e `glob`/`minimatch`
  (dentro workbox-build, solo in build).

### 7.7 Scarto per rinfresco (2026-12-07)

Richiesta: la pasta madre vive in acqua, perde lievito a contatto con l'acqua e si secca un po' in alto: serve un
margine per ogni rinfresco, non solo uno globale.

- Ogni rinfresco ha `scarto` (frazione 0–0,5, assente = 0) nelle impostazioni e nei `parametri` di ogni giornata.
- Lo scarto si toglie **prima** del rinfresco: `scarto = ⌈presa × s⌉`, `rinfrescata = presa − scarto`, poi farina e
  acqua come sempre sulla pasta rinfrescata. `moltiplicatore = (1 − s) × (1 + f/100 × (1 + a))`.
- Partenza = `⌈obiettivo / M⌉`, poi +1 g finché la catena non arriva all'obiettivo (con lo scarto arrotondato per
  eccesso possono mancare un paio di grammi). Con scarto 0 i risultati sono identici a prima e al foglio di calcolo.
- Il margine globale resta come **margine finale** (pasta che resta nella ciotola dopo l'ultimo rinfresco).
- Esempio: 100 g, 5% a ogni rinfresco → 100−5=95 +86+31 = 212 → 212−11=201 +181+73 = 455 → 455−23=432 +389+156 = 977.
- Anche il foglio di calcolo ha lo scarto: colonna "Scarto prima del rinfresco" in Impostazioni (di base 0%), tabella dei
  rinfreschi con Prendi / Togli: scarto / Rinfresca / Farina / Acqua / Totale. La partenza viene dal foglio nascosto
  "Calcoli", che prova ⌈obiettivo/M⌉ e i tre grammi successivi e sceglie il primo che basta (stessi risultati del sito,
  verificati: 160 g senza scarto, 182 g con 5% e margine 0, inverso 100 g → 977 g).

### 7.8 Notifiche sugli iscritti (2026-12-07)

Workflow `.github/workflows/iscritti.yml`, ogni ora (minuto 17) e a mano, script `scripts/controlla-iscritti.mjs`:
- legge `contatori/utenti.n` e `config/limiti.maxUtenti`;
- issue "Iscritti a Pasta Madre" (etichetta `iscritti`, assegnata al proprietario): un commento quando il numero cambia
  e quando le registrazioni si chiudono o riaprono; lo stato è in un commento HTML nascosto
  `<!-- iscritti:N registrazioni:aperte|chiuse -->`;
- una issue per soglia raggiunta (10, 25, 50, 100, 250, 500, 1000; etichetta `soglia-iscritti`);
- iscritti ≥ limite → `client.permissions.disabledUserSignup = true` su Firebase Auth (vale anche per Google); sotto
  il limite → `false`;
- solo numeri nelle issue: il repository è pubblico.

Accesso a Google Cloud senza chiavi: Workload Identity Federation (pool `github`, provider `pastamadre`, condizione
`repository == MarKco/pastaMadre && ref == refs/heads/main`), account di servizio `notifiche-github` con il ruolo su
misura `notificheUtenti` (`datastore.entities.get`, `firebaseauth.configs.get`, `firebaseauth.configs.update`).
Secret: `GCP_WIF_PROVIDER`, `GCP_SA_EMAIL`, `VITE_FIREBASE_PROJECT_ID`. Provato il 2026-12-07: chiusura e
riapertura delle registrazioni con il limite portato temporaneamente a 2.

### 7.9 Da fare

- Registrazione senza email obbligatoria (proposta: email facoltativa, senza email niente recupero password).
- Login con Apple (serve un account Apple Developer a pagamento).
- App Check con reCAPTCHA v3.
