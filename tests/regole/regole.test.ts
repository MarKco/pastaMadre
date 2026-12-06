import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-pastamadre",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const impostazioni = { rinfreschi: [{ farina: 90, acqua: 0.35 }], riserva: 300, margine: 0.03, aggiornato: serverTimestamp() };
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

describe("regole Firestore", () => {
  it("chi non è entrato non legge né scrive nulla", async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, "utenti/anna")));
    await assertFails(setDoc(doc(db, "utenti/anna"), impostazioni));
    await assertFails(getDoc(doc(db, "utenti/anna/giornate/2026-12-07")));
  });

  it("ognuno gestisce i propri dati", async () => {
    const db = env.authenticatedContext("anna").firestore();
    await assertSucceeds(setDoc(doc(db, "utenti/anna"), impostazioni));
    await assertSucceeds(getDoc(doc(db, "utenti/anna")));
    await assertSucceeds(setDoc(doc(db, "utenti/anna/giornate/2026-12-07"), giornata("2026-12-07")));
    await assertSucceeds(getDoc(doc(db, "utenti/anna/giornate/2026-12-07")));
    await assertSucceeds(setDoc(doc(db, "utenti/anna/preferiti/p1"), { nome: "Colomba", grammi: 900, aggiornato: serverTimestamp() }));
    await assertSucceeds(deleteDoc(doc(db, "utenti/anna/giornate/2026-12-07")));
    await assertSucceeds(deleteDoc(doc(db, "utenti/anna/preferiti/p1")));
    await assertSucceeds(deleteDoc(doc(db, "utenti/anna")));
  });

  it("nessuno legge o scrive i dati di un altro", async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      const admin = c.firestore();
      await setDoc(doc(admin, "utenti/anna"), impostazioni);
      await setDoc(doc(admin, "utenti/anna/giornate/2026-12-07"), giornata("2026-12-07"));
    });
    const bruno = env.authenticatedContext("bruno").firestore();
    await assertFails(getDoc(doc(bruno, "utenti/anna")));
    await assertFails(getDoc(doc(bruno, "utenti/anna/giornate/2026-12-07")));
    await assertFails(setDoc(doc(bruno, "utenti/anna/giornate/2026-12-08"), giornata("2026-12-08")));
    await assertFails(deleteDoc(doc(bruno, "utenti/anna/giornate/2026-12-07")));
    await assertFails(setDoc(doc(bruno, "utenti/anna/preferiti/x"), { nome: "X", grammi: 1, aggiornato: serverTimestamp() }));
  });

  it("dati non validi vengono rifiutati", async () => {
    const db = env.authenticatedContext("anna").firestore();
    await assertFails(setDoc(doc(db, "utenti/anna"), { ...impostazioni, riserva: -5 }));
    await assertFails(setDoc(doc(db, "utenti/anna"), { ...impostazioni, margine: 3 }));
    await assertFails(setDoc(doc(db, "utenti/anna"), { ...impostazioni, rinfreschi: [] }));
    await assertFails(setDoc(doc(db, "utenti/anna"), { ...impostazioni, admin: true }));
    await assertFails(setDoc(doc(db, "utenti/anna/giornate/ieri"), giornata("ieri")));
    await assertFails(setDoc(doc(db, "utenti/anna/giornate/2026-12-07"), giornata("2026-12-08")));
    await assertFails(setDoc(doc(db, "utenti/anna/preferiti/p"), { nome: "", grammi: 10, aggiornato: serverTimestamp() }));
    await assertFails(setDoc(doc(db, "utenti/anna/preferiti/p"), { nome: "A", grammi: 1e9, aggiornato: serverTimestamp() }));
  });

  it("le altre collezioni sono chiuse", async () => {
    const db = env.authenticatedContext("anna").firestore();
    await assertFails(getDoc(doc(db, "altro/x")));
    await assertFails(setDoc(doc(db, "altro/x"), { a: 1 }));
  });
});
