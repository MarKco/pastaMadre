# Pasta Madre: calcolo dei rinfreschi

> *Quanta pasta madre devo mettere nel 1° rinfresco perché, dopo l'ultimo, ne abbia abbastanza per tutti gli impasti
> di oggi più la riserva per domani?*

Pensato per chiunque faccia lievitati con la pasta madre (panettoni, colombe, pane…), la rinfreschi più volte al giorno,
impasti con il risultato dell'ultimo rinfresco e ne tenga una parte come riserva per ricominciare il giorno dopo.

**Sito: https://markco.github.io/pastaMadre/**

Il progetto ha due forme, con le stesse regole di calcolo:

| | Cosa | Dove |
|---|---|---|
| **Sito** | Account personale, salvataggio automatico, storico, preferiti, modalità cucina, app installabile, funziona senza rete | `src/` |
| **Foglio di calcolo** | Excel (`.xlsx`) e LibreOffice/ONLYOFFICE (`.ods`), 3 rinfreschi, nessun account | [`foglio-di-calcolo/`](foglio-di-calcolo/) |

Regole, decisioni e casi di prova: **[SPECIFICHE.md](SPECIFICHE.md)** (fonte di verità per ogni nuova versione).

---

## Il calcolo in breve

Di base, per ogni 100 g di pasta madre: 90 g di farina e acqua al 35% della farina (1° rinfresco) o al 40% (2° e 3°).
La pasta madre cresce di ×2,215, poi ×2,26 e ×2,26: in tutto circa **×11,31**. A ogni rinfresco si usa tutta la pasta
ottenuta dal precedente.

```
obiettivo = ⌈(somma impasti + riserva) × (1 + margine)⌉
partenza  = ⌈obiettivo / moltiplicatore totale⌉
farina e acqua di ogni rinfresco arrotondate per eccesso al grammo
```

Esempio: 1.450 g di impasti, 300 g di riserva e margine del 3% → **160 g** di partenza, 1.816 g dopo il 3° rinfresco.

---

## Il sito

### Funzioni
- **Oggi**: impasti del giorno (con i preferiti a portata di tocco), riserva, margine, "pasta madre che ho adesso".
  Il risultato si aggiorna mentre scrivi e **si salva da solo**.
- **Riserva concatenata**: la giornata nuova compila "ho adesso" con la riserva dell'ultima giornata salvata.
- **Modalità cucina**: un rinfresco alla volta, numeri grandi, "Fatto ✓", schermo sempre acceso.
- **Al contrario**: da una quantità di partenza, quanta pasta madre resta per gli impasti.
- **Storico**: una scheda per giorno; si può rivedere, rifare uguale oggi o eliminare.
- **Impostazioni**: da 1 a 5 rinfreschi con farina e acqua per ognuno, valori di partenza, tema chiaro/scuro/automatico,
  download del foglio di calcolo, eliminazione dell'account con tutti i dati.
- **App installabile (PWA)** e funzionamento senza rete (cache persistente di Firestore).
- Accesso con **email e password** o con **Google**. Pagina privacy.

### Tecnologia
React 18 + TypeScript + Vite · Firebase Authentication + Firestore · vite-plugin-pwa · Vitest ·
pubblicato su GitHub Pages con GitHub Actions.

```
src/
├── lib/calcolo.ts     motore di calcolo (puro, testato)
├── lib/dati.ts        modello dei dati e accesso a Firestore
├── lib/hooks.ts       salvataggio automatico, storico, preferiti, tema
├── lib/auth.tsx       accesso, registrazione, eliminazione account
├── lib/firebase.ts    inizializzazione (configurazione dalle variabili d'ambiente)
├── components/        interfaccia comune
└── pages/             Oggi, Cucina, Contrario, Storico, Preferiti, Impostazioni, Accedi, Privacy, Guida
tests/                 test del calcolo (casi di SPECIFICHE §4) e delle regole Firestore
firestore.rules        ogni utente legge e scrive solo i propri dati
```

### Sviluppo in locale

Serve Node 22 o più recente.

```bash
npm install
npm test                 # test del calcolo
```

**Con gli emulatori** (nessun dato reale, nessuna configurazione; serve Java):
```bash
npm run emulatori        # in un terminale: Auth + Firestore su 127.0.0.1, interfaccia su :4000
npm run dev:emulatori    # in un altro: http://localhost:5173/pastaMadre/
npm run test:regole      # test delle regole di sicurezza sull'emulatore
```

**Con il progetto Firebase vero**: copia `.env.example` in `.env.local`, compila i valori
(`firebase apps:sdkconfig WEB --project <id>`), poi `npm run dev`.

### Configurazione e segreti

La configurazione web di Firebase **non è nel repository**:
- in locale sta in `.env.local` (escluso da git);
- in produzione sta nei **secret** del repository GitHub (`VITE_FIREBASE_*`, `VITE_CONTACT_EMAIL`, facoltativo
  `VITE_RECAPTCHA_SITE_KEY`), che il workflow passa alla build.

Nel sito pubblicato la configurazione è comunque visibile, come in ogni sito che usa Firebase: non è un segreto.
La protezione dei dati sta in:
- `firestore.rules`;
- domini autorizzati di Firebase Auth;
- chiave API limitata ai domini del sito;
- App Check (se configurato).

### Pubblicazione
- **Sito**: ogni push su `main` esegue `.github/workflows/pubblica.yml` (test, build, pubblicazione su GitHub Pages).
- **Regole Firestore**: `firebase deploy --only firestore:rules --project <id>`. L'id del progetto non è nel repository
  (`.firebaserc` è escluso).

---

## Il foglio di calcolo

Vedi [`foglio-di-calcolo/`](foglio-di-calcolo/): file pronti, [guida all'uso](foglio-di-calcolo/GUIDA_USO.md) e
generatori Python.

```bash
cd foglio-di-calcolo
python3 -m venv .venv && .venv/bin/pip install openpyxl formulas
.venv/bin/python genera_excel.py && .venv/bin/python xlsx_to_ods.py
```

Note:
- `xlsx_to_ods.py` scrive l'ODF direttamente, senza LibreOffice.
- Nelle condizioni delle convalide ODF gli argomenti vanno separati con la **virgola**
  (`cell-content-is-between(0,100000)`). Con `;` ONLYOFFICE rifiuta qualsiasi valore.
- Il sito offre i due file come download: la build li copia da questa cartella.
