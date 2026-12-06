# Guida all'uso: calcolo dei rinfreschi della pasta madre

Questo foglio di calcolo ti dice **quanta pasta madre mettere nel primo rinfresco** per avere, dopo il terzo,
abbastanza pasta madre per tutti gli impasti del giorno **e** la riserva da tenere per domani.

Ti dice anche quanta farina e quanta acqua pesare a ogni rinfresco.

---

Preferisci usarlo dal telefono, con lo storico e i preferiti? C'è anche il sito: **https://markco.github.io/pastaMadre/**

---

## Quale file aprire

Ci sono due file con lo stesso contenuto. Usa quello adatto al programma che hai:

| File | Si apre con |
|---|---|
| `Pasta_Madre_Rinfreschi.xlsx` | Microsoft Excel (va bene anche con ONLYOFFICE) |
| `Pasta_Madre_Rinfreschi.ods` | ONLYOFFICE o LibreOffice |

Fai doppio clic sul file. In basso vedi tre linguette, cioè tre fogli:

1. **Rinfreschi**: quello che userai tutti i giorni
2. **Quanta ne avrò**: il calcolo al contrario
3. **Impostazioni**: le proporzioni dei rinfreschi (di solito non si toccano)

---

## La regola d'oro: scrivi solo nelle caselle gialle

Le caselle **gialle** sono quelle da compilare. Tutto il resto si calcola da solo ed è bloccato,
così non si rischia di cancellare un calcolo per sbaglio.

Se provi a scrivere in una casella bianca, il programma ti avvisa che è protetta: è normale.

---

## Come si usa ogni giorno (foglio "Rinfreschi")

### Passo 1: scrivi gli impasti di oggi

Nella sezione **1. Impasti di oggi** scrivi, una riga per impasto:

- a sinistra il **nome** dell'impasto (per esempio "Panettone", "Colomba", "Pane");
- a destra i **grammi di pasta madre** che servono per quell'impasto (per esempio `1450`).

Scrivi solo il numero, senza "g": la "g" la aggiunge il foglio da solo.

Puoi usare fino a 12 righe. Le righe vuote non contano. Sotto vedi il **totale**.

> La prima volta trovi una riga di esempio, "Esempio: panettone" con 1.450 g.
> Cancellala (selezionala e premi il tasto **Canc**) e scrivi i tuoi impasti.

### Passo 2: controlla riserva e margine

Nella sezione **2. Riserva e sicurezza**:

- **Riserva da tenere per domani**: già impostata a 300 g. Cambiala se domani ti serve di più o di meno.
- **Margine di sicurezza**: già impostato al 3%. Serve a coprire la pasta che resta attaccata alla ciotola
  e il piccolo calo di peso. Se non lo vuoi, scrivi `0`.
- **Pasta madre che ho adesso**: è facoltativa. Se pesi la riserva di ieri e scrivi qui il peso,
  il foglio ti dice se basta.

### Passo 3: leggi il risultato

Nella sezione **3. Risultato** trovi, in grande:

> **PASTA MADRE DA RINFRESCARE AL 1° RINFRESCO**

Questo è il numero che ti serve: è la pasta madre da cui partire.

Subito sotto, se hai scritto quanta pasta madre hai adesso, compare uno di questi messaggi:

- **"OK, basta! Avanzano … g che non servono."**: puoi partire.
- **"ATTENZIONE: non basta, mancano … g."**: la riserva di ieri è troppo poca. Riduci qualche impasto o la riserva per domani.

### Passo 4: pesa e rinfresca

La sezione **4. I tre rinfreschi** ti dice cosa pesare a ogni rinfresco:

| Rinfresco | Pasta madre | Farina | Acqua | Totale ottenuto |
|---|---|---|---|---|
| 1° | quella di partenza | da pesare | da pesare | quanta ne avrai |
| 2° | **tutta** quella del 1° | da pesare | da pesare | quanta ne avrai |
| 3° | **tutta** quella del 2° | da pesare | da pesare | quanta ne avrai |

A ogni rinfresco si usa **tutta** la pasta madre ottenuta da quello prima.

### Passo 5: dividi la pasta madre dopo il 3° rinfresco

La sezione **5. Dopo il 3° rinfresco: dividi così** ti dice come dividerla:

- quanta usarne **per gli impasti**;
- quanta tenerne come **riserva per domani**, da lasciare a temperatura ambiente;
- quanto resta come **avanzo di sicurezza**.

In fondo c'è una frase che ti dice **quanto potrai impastare al massimo domani** con la riserva che tieni.
Se domani hai in programma più impasti, aumenta la riserva già oggi.

---

## Un esempio completo

Domani ti servono **1.450 g** di pasta madre per impastare, vuoi tenere **300 g** di riserva, e lasci il margine al **3%**.

Il foglio ti dice di partire con **160 g** di pasta madre. Poi pesi:

| Rinfresco | Pasta madre | Farina | Acqua | Totale |
|---|---|---|---|---|
| 1° | 160 g | 144 g | 51 g | 355 g |
| 2° | 355 g | 320 g | 128 g | 803 g |
| 3° | 803 g | 723 g | 290 g | 1.816 g |

Dopo il 3° rinfresco dividi così: **1.450 g** per impastare, **300 g** di riserva per domani, **66 g** di avanzo.

---

## Il calcolo al contrario (foglio "Quanta ne avrò")

Usalo quando hai già una certa quantità di pasta madre e vuoi sapere **quanto potrai impastare**.

1. Scrivi quanta pasta madre metti nel 1° rinfresco.
2. Controlla riserva per domani e margine.
3. Leggi in grande la **PASTA MADRE DISPONIBILE PER GLI IMPASTI**.

Esempio: con **158 g** di partenza ottieni 1.800 g dopo il 3° rinfresco. Tenendo 300 g di riserva,
puoi usare **1.447 g** per gli impasti.

---

## Il foglio "Impostazioni"

Qui ci sono le proporzioni dei tre rinfreschi:

| Rinfresco | Farina ogni 100 g di pasta madre | Acqua (sulla farina) |
|---|---|---|
| 1° | 90 g | 35% |
| 2° | 90 g | 40% |
| 3° | 90 g | 40% |

Cambiale solo se cambi il tuo modo di rinfrescare. Il resto del file si adatta da solo.

---

## Domande frequenti

**Perché i grammi di acqua sono a volte un po' "strani", tipo 51 invece di 50?**
Il foglio arrotonda sempre **per eccesso**, così la pasta madre ottenuta non è mai meno di quella che serve.
La differenza è di uno o due grammi.

**Ho scritto un numero e compare "Valore non valido".**
Nelle caselle dei grammi vanno solo numeri da 0 in su. Nelle percentuali vanno valori tra 0% e 100%.
Chiudi il messaggio (pulsante **OK**, **Riprova** o **Annulla**, dipende dal programma) e scrivi di nuovo il numero.

**Il risultato non cambia quando scrivo.**
Premi **Invio** dopo aver scritto il numero, oppure clicca su un'altra casella.

**Ho fatto un pasticcio e non so più cosa ho cambiato.**
Chiudi il file **senza salvare** e riaprilo. Conviene tenere da parte una copia del file originale.

**Posso fare 2 o 4 rinfreschi invece di 3?**
No, per ora il foglio calcola sempre 3 rinfreschi.

**Voglio modificare una casella bianca (bloccata).**
Di solito non serve. Se proprio devi, togli la protezione del foglio, che non ha password:
- in **Excel**: menu *Revisione* → *Rimuovi protezione foglio*;
- in **ONLYOFFICE**: scheda *Protezione* → *Proteggi foglio* (clicca per disattivarla);
- in **LibreOffice**: menu *Strumenti* → *Proteggi foglio*.

Ricordati poi di rimetterla.
