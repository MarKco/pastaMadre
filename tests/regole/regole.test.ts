import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import {
  deleteDoc,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

const MAX_UTENTI = 3;
const MAX_SCRITTURE = 5;
let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-pastamadre",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const admin = c.firestore();
    await setDoc(doc(admin, "config/limiti"), { maxUtenti: MAX_UTENTI, maxScrittureGiorno: MAX_SCRITTURE });
    await setDoc(doc(admin, "contatori/utenti"), { n: 0 });
  });
});

const giornoUtc = () => Math.floor(Date.now() / 86400000);
const dataLocale = (giorniDaOggi = 0) => {
  const d = new Date(Date.now() + giorniDaOggi * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const IMPOSTAZIONI = { rinfreschi: [{ farina: 90, acqua: 0.35 }], riserva: 300, margine: 0.03 };
const giornata = (data: string) => ({
  data,
  impasti: [{ id: "a", nome: "Panettone", grammi: 1450 }],
  riserva: 300,
  margine: 0.03,
  hoAdesso: null,
  hoAdessoDaGiornata: null,
  parametri: [{ farina: 90, acqua: 0.35 }, { farina: 90, acqua: 0.4 }, { farina: 90, acqua: 0.4 }],
  fatti: [true, false, false],
  riepilogo: { partenza: 160, totaleImpasti: 1450, ottenuto: 1816, numeroImpasti: 1 },
  aggiornato: serverTimestamp(),
});

const db = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;

/** Come assicuraIscrizione() nel sito. */
function iscrivi(f: Firestore, uid: string) {
  const b = writeBatch(f);
  b.set(doc(f, `iscritti/${uid}`), { creato: serverTimestamp() });
  b.update(doc(f, "contatori/utenti"), { n: increment(1) });
  b.set(doc(f, `utenti/${uid}`), { ...IMPOSTAZIONI, uso: { giorno: giornoUtc(), n: 1 }, aggiornato: serverTimestamp() });
  return b.commit();
}
/** Come conContatore() nel sito: scrittura + contatore giornaliero +1 nello stesso batch. */
function conContatore(f: Firestore, uid: string, percorso: string, dati: Record<string, unknown>) {
  const b = writeBatch(f);
  b.set(doc(f, `utenti/${uid}`), { uso: { n: increment(1) } }, { merge: true });
  b.set(doc(f, percorso), dati);
  return b.commit();
}
/** Libera il posto, come eliminaTuttiIDati(). */
function liberaPosto(f: Firestore, uid: string) {
  const b = writeBatch(f);
  b.delete(doc(f, `utenti/${uid}`));
  b.delete(doc(f, `iscritti/${uid}`));
  b.update(doc(f, "contatori/utenti"), { n: increment(-1) });
  return b.commit();
}

describe("accesso ai dati", () => {
  it("chi non è entrato non legge né scrive nulla", async () => {
    const f = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(f, "utenti/anna")));
    await assertFails(getDoc(doc(f, "contatori/utenti")));
    await assertFails(getDoc(doc(f, "config/limiti")));
    await assertFails(setDoc(doc(f, "utenti/anna"), IMPOSTAZIONI));
  });

  it("un utente iscritto gestisce i propri dati", async () => {
    const f = db("anna");
    await assertSucceeds(iscrivi(f, "anna"));
    await assertSucceeds(getDoc(doc(f, "utenti/anna")));
    await assertSucceeds(conContatore(f, "anna", `utenti/anna/giornate/${dataLocale()}`, giornata(dataLocale())));
    await assertSucceeds(conContatore(f, "anna", "utenti/anna/preferiti/p1", { nome: "Colomba", grammi: 900, aggiornato: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(f, "utenti/anna"), { ...IMPOSTAZIONI, riserva: 350, uso: { n: increment(1) } }, { merge: true }));
    await assertSucceeds(getDoc(doc(f, `utenti/anna/giornate/${dataLocale()}`)));
    await assertSucceeds(deleteDoc(doc(f, `utenti/anna/giornate/${dataLocale()}`)));
    await assertSucceeds(deleteDoc(doc(f, "utenti/anna/preferiti/p1")));
    await assertSucceeds(liberaPosto(f, "anna"));
  });

  it("nessuno legge o scrive i dati di un altro", async () => {
    await iscrivi(db("anna"), "anna");
    await conContatore(db("anna"), "anna", `utenti/anna/giornate/${dataLocale()}`, giornata(dataLocale()));
    const f = db("bruno");
    await iscrivi(f, "bruno");
    await assertFails(getDoc(doc(f, "utenti/anna")));
    await assertFails(getDoc(doc(f, `utenti/anna/giornate/${dataLocale()}`)));
    await assertFails(conContatore(f, "anna", `utenti/anna/giornate/${dataLocale(1)}`, giornata(dataLocale(1))));
    await assertFails(deleteDoc(doc(f, `utenti/anna/giornate/${dataLocale()}`)));
    await assertFails(getDoc(doc(f, "iscritti/anna")));
    await assertFails(deleteDoc(doc(f, "iscritti/anna")));
  });

  it("le altre collezioni e la configurazione non si toccano", async () => {
    const f = db("anna");
    await iscrivi(f, "anna");
    await assertSucceeds(getDoc(doc(f, "config/limiti")));
    await assertFails(setDoc(doc(f, "config/limiti"), { maxUtenti: 1000, maxScrittureGiorno: 1e6 }));
    await assertFails(setDoc(doc(f, "contatori/utenti"), { n: 0 }));
    await assertFails(getDoc(doc(f, "altro/x")));
    await assertFails(setDoc(doc(f, "altro/x"), { a: 1 }));
  });
});

describe("posti limitati", () => {
  it(`al massimo ${MAX_UTENTI} iscritti; chi esce libera il posto`, async () => {
    for (let i = 1; i <= MAX_UTENTI; i++) await assertSucceeds(iscrivi(db(`u${i}`), `u${i}`));
    await assertFails(iscrivi(db("ultimo"), "ultimo"));
    await assertSucceeds(liberaPosto(db("u1"), "u1"));
    await assertSucceeds(iscrivi(db("ultimo"), "ultimo"));
  });

  it("senza posto non si scrive niente", async () => {
    const f = db("abusivo");
    await assertFails(setDoc(doc(f, "utenti/abusivo"), { ...IMPOSTAZIONI, uso: { giorno: giornoUtc(), n: 1 } }));
    await assertFails(conContatore(f, "abusivo", `utenti/abusivo/giornate/${dataLocale()}`, giornata(dataLocale())));
  });

  it("il contatore dei posti non si può truccare", async () => {
    const f = db("furbo");
    // posto senza contatore
    await assertFails(setDoc(doc(f, "iscritti/furbo"), { creato: serverTimestamp() }));
    // contatore senza posto, o di più di uno
    await assertFails(updateDoc(doc(f, "contatori/utenti"), { n: increment(1) }));
    await assertFails(updateDoc(doc(f, "contatori/utenti"), { n: -100 }));
    const b = writeBatch(f);
    b.set(doc(f, "iscritti/furbo"), { creato: serverTimestamp() });
    b.update(doc(f, "contatori/utenti"), { n: increment(2) });
    await assertFails(b.commit());
    // dopo l'iscrizione non può abbassare il contatore restando iscritto
    await iscrivi(f, "furbo");
    await assertFails(updateDoc(doc(f, "contatori/utenti"), { n: increment(-1) }));
  });
});

describe("limite giornaliero di scritture", () => {
  it(`al massimo ${MAX_SCRITTURE} scritture al giorno`, async () => {
    const f = db("anna");
    await iscrivi(f, "anna"); // n = 1
    for (let i = 2; i <= MAX_SCRITTURE; i++) {
      await assertSucceeds(conContatore(f, "anna", `utenti/anna/giornate/${dataLocale()}`, giornata(dataLocale())));
    }
    await assertFails(conContatore(f, "anna", `utenti/anna/giornate/${dataLocale()}`, giornata(dataLocale())));
    await assertFails(setDoc(doc(f, "utenti/anna"), { uso: { n: increment(1) } }, { merge: true }));
    // non si può azzerare il contatore restando nello stesso giorno
    await assertFails(setDoc(doc(f, "utenti/anna"), { uso: { giorno: giornoUtc(), n: 1 } }, { merge: true }));
    await assertFails(setDoc(doc(f, "utenti/anna"), { uso: { giorno: giornoUtc() + 5, n: 1 } }, { merge: true }));
  });

  it("il giorno dopo il contatore riparte da 1", async () => {
    const f = db("anna");
    await iscrivi(f, "anna");
    await env.withSecurityRulesDisabled((c) =>
      setDoc(doc(c.firestore(), "utenti/anna"), { uso: { giorno: giornoUtc() - 1, n: MAX_SCRITTURE } }, { merge: true }),
    );
    await assertFails(setDoc(doc(f, "utenti/anna"), { uso: { n: increment(1) } }, { merge: true }));
    const b = writeBatch(f);
    b.set(doc(f, "utenti/anna"), { uso: { giorno: giornoUtc(), n: 1 } }, { merge: true });
    b.set(doc(f, `utenti/anna/giornate/${dataLocale()}`), giornata(dataLocale()));
    await assertSucceeds(b.commit());
  });

  it("ogni scrittura di dati deve far avanzare il contatore", async () => {
    const f = db("anna");
    await iscrivi(f, "anna");
    await assertFails(setDoc(doc(f, `utenti/anna/giornate/${dataLocale()}`), giornata(dataLocale())));
    await assertFails(setDoc(doc(f, "utenti/anna/preferiti/p"), { nome: "A", grammi: 1, aggiornato: serverTimestamp() }));
  });

  it("le giornate si scrivono solo per date vicine a oggi", async () => {
    const f = db("anna");
    await iscrivi(f, "anna");
    await assertSucceeds(conContatore(f, "anna", `utenti/anna/giornate/${dataLocale(-1)}`, giornata(dataLocale(-1))));
    await assertSucceeds(conContatore(f, "anna", `utenti/anna/giornate/${dataLocale(1)}`, giornata(dataLocale(1))));
    await assertFails(conContatore(f, "anna", "utenti/anna/giornate/2020-01-01", giornata("2020-01-01")));
    await assertFails(conContatore(f, "anna", `utenti/anna/giornate/${dataLocale(10)}`, giornata(dataLocale(10))));
  });
});

describe("dati non validi", () => {
  it("vengono rifiutati", async () => {
    const f = db("anna");
    await iscrivi(f, "anna");
    const imp = (extra: Record<string, unknown>) => setDoc(doc(f, "utenti/anna"), { ...IMPOSTAZIONI, uso: { n: increment(1) }, ...extra }, { merge: true });
    await assertFails(imp({ riserva: -5 }));
    await assertFails(imp({ margine: 3 }));
    await assertFails(imp({ rinfreschi: [] }));
    await assertFails(imp({ admin: true }));
    await assertFails(conContatore(f, "anna", "utenti/anna/giornate/ieri", giornata("ieri")));
    await assertFails(conContatore(f, "anna", `utenti/anna/giornate/${dataLocale()}`, giornata(dataLocale(1))));
    await assertFails(conContatore(f, "anna", "utenti/anna/preferiti/p", { nome: "", grammi: 10, aggiornato: serverTimestamp() }));
    await assertFails(conContatore(f, "anna", "utenti/anna/preferiti/p", { nome: "A", grammi: 1e9, aggiornato: serverTimestamp() }));
  });
});
