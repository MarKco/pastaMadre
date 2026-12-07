/**
 * Dati dell'utente su Firestore.
 *
 *   utenti/{uid}                       impostazioni personali + contatore giornaliero `uso`
 *   utenti/{uid}/giornate/{AAAA-MM-GG}  una scheda per giorno (salvataggio automatico)
 *   utenti/{uid}/preferiti/{id}        impasti preferiti
 *   iscritti/{uid}                     "posto" occupato dall'utente (le regole limitano il numero di posti)
 *   contatori/utenti                   { n }: quanti posti sono occupati
 *   config/limiti                      { maxUtenti, maxScrittureGiorno } (si cambia solo dalla console)
 *
 * Le regole (firestore.rules) permettono a ogni utente di leggere e scrivere solo sotto utenti/{suo uid}.
 * Ogni scrittura di dati deve far avanzare di 1 il contatore `uso` nello stesso batch: così le regole
 * limitano le scritture di ogni utente a `maxScrittureGiorno` al giorno (giorno UTC).
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type WriteBatch,
} from "firebase/firestore";
import {
  MARGINE_DEFAULT,
  RINFRESCHI_DEFAULT,
  RISERVA_DEFAULT,
  calcolaDiretto,
  type Impasto,
  type ParametriRinfresco,
} from "./calcolo";
import { db } from "./firebase";

export interface Impostazioni {
  rinfreschi: ParametriRinfresco[];
  riserva: number;
  margine: number;
}

export interface Giornata {
  data: string;
  impasti: Impasto[];
  riserva: number;
  margine: number;
  hoAdesso: number | null;
  /** true se "ho adesso" è stato compilato in automatico con la riserva dell'ultima giornata */
  hoAdessoDaGiornata: string | null;
  /** parametri dei rinfreschi usati quel giorno (copia delle impostazioni) */
  parametri: ParametriRinfresco[];
  /** modalità cucina: rinfreschi già fatti */
  fatti: boolean[];
  /** riassunto per lo storico */
  riepilogo: { partenza: number; totaleImpasti: number; ottenuto: number; numeroImpasti: number };
}

export interface Preferito {
  id: string;
  nome: string;
  grammi: number;
}

export const IMPOSTAZIONI_DEFAULT: Impostazioni = {
  rinfreschi: RINFRESCHI_DEFAULT,
  riserva: RISERVA_DEFAULT,
  margine: MARGINE_DEFAULT,
};

export const refUtente = (uid: string) => doc(db, "utenti", uid);
export const refGiornate = (uid: string) => collection(db, "utenti", uid, "giornate");
export const refGiornata = (uid: string, data: string) => doc(db, "utenti", uid, "giornate", data);
export const refPreferiti = (uid: string) => collection(db, "utenti", uid, "preferiti");
export const refIscritto = (uid: string) => doc(db, "iscritti", uid);
export const refContatoreUtenti = doc(db, "contatori", "utenti");
export const refLimiti = doc(db, "config", "limiti");

// ------------------------------------------------------------------ limiti e contatore giornaliero

export interface Uso {
  giorno: number;
  n: number;
}
export interface Limiti {
  maxUtenti: number;
  maxScrittureGiorno: number;
}

/** Giorno UTC come numero intero (lo stesso che calcolano le regole da request.time). */
export const giornoUtc = (ms = Date.now()) => Math.floor(ms / 86400000);

let usoCorrente: Uso | null = null;
let limitiCorrenti: Limiti | null = null;
export const impostaUso = (u: Uso | null) => void (usoCorrente = u);
export const impostaLimiti = (l: Limiti | null) => void (limitiCorrenti = l);

/** true se oggi l'utente ha già fatto tutti i salvataggi permessi. */
export function limiteRaggiunto(): boolean {
  return Boolean(usoCorrente && limitiCorrenti && usoCorrente.giorno === giornoUtc() && usoCorrente.n >= limitiCorrenti.maxScrittureGiorno);
}
export const maxScrittureGiorno = () => limitiCorrenti?.maxScrittureGiorno ?? null;

function campoUso(alternativo: boolean) {
  const oggiUtc = giornoUtc();
  const stessoGiorno = usoCorrente?.giorno === oggiUtc;
  // Tentativo normale: stesso giorno → +1, giorno nuovo → riparte da 1.
  // Alternativo (se le regole hanno rifiutato, per esempio per l'orologio del dispositivo a cavallo della mezzanotte UTC):
  // prova l'altra strada.
  if (stessoGiorno !== alternativo) return { n: increment(1) };
  return { giorno: stessoGiorno ? oggiUtc + 1 : oggiUtc, n: 1 };
}

const negato = (e: unknown) => (e as { code?: string })?.code === "permission-denied";

/** Esegue scritture insieme all'avanzamento del contatore giornaliero (stesso batch). */
async function conContatore(uid: string, campiUtente: Record<string, unknown> | null, altre?: (b: WriteBatch) => void) {
  const tenta = async (alternativo: boolean) => {
    const b = writeBatch(db);
    b.set(refUtente(uid), { ...(campiUtente ?? {}), uso: campoUso(alternativo) }, { merge: true });
    altre?.(b);
    await b.commit();
  };
  try {
    await tenta(false);
  } catch (e) {
    if (!negato(e) || limiteRaggiunto()) throw e;
    await tenta(true);
  }
}

export type EsitoIscrizione = "ok" | "chiuse" | "errore";

/**
 * Al primo accesso occupa un posto: iscritti/{uid} + contatore utenti +1 + documento utente, in un solo batch.
 * Le regole lo rifiutano se i posti sono finiti (contatori/utenti.n >= config/limiti.maxUtenti).
 */
export async function assicuraIscrizione(uid: string): Promise<EsitoIscrizione> {
  try {
    if ((await getDoc(refIscritto(uid))).exists()) return "ok";
  } catch {
    return "ok"; // senza rete e senza cache: si prosegue, le scritture si sincronizzeranno (o verranno rifiutate) dopo
  }
  const pieno = async () => {
    try {
      const [c, l] = await Promise.all([getDoc(refContatoreUtenti), getDoc(refLimiti)]);
      return Number(c.get("n") ?? 0) >= Number(l.get("maxUtenti") ?? 0);
    } catch {
      return false;
    }
  };
  if (await pieno()) return "chiuse";
  for (const delta of [0, 1, -1]) {
    try {
      const b = writeBatch(db);
      b.set(refIscritto(uid), { creato: serverTimestamp() });
      b.update(refContatoreUtenti, { n: increment(1) });
      b.set(refUtente(uid), { ...IMPOSTAZIONI_DEFAULT, uso: { giorno: giornoUtc() + delta, n: 1 }, aggiornato: serverTimestamp() });
      await b.commit();
      return "ok";
    } catch (e) {
      if (!negato(e)) return "errore";
      if (await pieno()) return "chiuse";
    }
  }
  return "errore";
}

/** Data locale AAAA-MM-GG (non UTC: a mezzanotte e mezza è già "domani" per chi usa il sito). */
export function oggi(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function dataLeggibile(data: string, conAnno = true): string {
  const [a, m, g] = data.split("-").map(Number);
  const t = new Date(a, m - 1, g).toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(conAnno ? { year: "numeric" } : {}),
  });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function normalizzaImpostazioni(d: Partial<Impostazioni> | undefined): Impostazioni {
  const rinfreschi =
    Array.isArray(d?.rinfreschi) && d!.rinfreschi.length > 0
      ? d!.rinfreschi.map((r) => ({ farina: Number(r.farina) || 0, acqua: Number(r.acqua) || 0, scarto: Number(r.scarto) || 0 }))
      : RINFRESCHI_DEFAULT;
  return {
    rinfreschi,
    riserva: typeof d?.riserva === "number" ? d.riserva : RISERVA_DEFAULT,
    margine: typeof d?.margine === "number" ? d.margine : MARGINE_DEFAULT,
  };
}

export function normalizzaGiornata(data: string, d: Partial<Giornata> | undefined, imp: Impostazioni): Giornata {
  return {
    data,
    impasti: Array.isArray(d?.impasti) ? d!.impasti : [],
    riserva: typeof d?.riserva === "number" ? d.riserva : imp.riserva,
    margine: typeof d?.margine === "number" ? d.margine : imp.margine,
    hoAdesso: typeof d?.hoAdesso === "number" ? d.hoAdesso : null,
    hoAdessoDaGiornata: d?.hoAdessoDaGiornata ?? null,
    parametri: Array.isArray(d?.parametri) && d!.parametri.length ? d!.parametri : imp.rinfreschi,
    fatti: Array.isArray(d?.fatti) ? d!.fatti : [],
    riepilogo: d?.riepilogo ?? { partenza: 0, totaleImpasti: 0, ottenuto: 0, numeroImpasti: 0 },
  };
}

export function riepilogo(g: Omit<Giornata, "riepilogo">): Giornata["riepilogo"] {
  const r = calcolaDiretto({ ...g, parametri: g.parametri });
  return {
    partenza: r.partenza,
    totaleImpasti: r.totaleImpasti,
    ottenuto: r.ottenuto,
    numeroImpasti: g.impasti.filter((i) => i.grammi > 0).length,
  };
}

export async function salvaImpostazioni(uid: string, imp: Impostazioni) {
  await conContatore(uid, { ...imp, aggiornato: serverTimestamp() });
}

export async function salvaGiornata(uid: string, g: Giornata) {
  const { riepilogo: _r, ...resto } = g;
  void _r;
  await conContatore(uid, null, (b) =>
    b.set(refGiornata(uid, g.data), { ...resto, riepilogo: riepilogo(resto), aggiornato: serverTimestamp() }),
  );
}

/** Ultima giornata salvata prima di `data` (per la riserva concatenata). */
export async function giornataPrecedente(uid: string, data: string): Promise<Giornata | null> {
  const q = query(refGiornate(uid), where("data", "<", data), orderBy("data", "desc"), limit(1));
  const s = await getDocs(q);
  if (s.empty) return null;
  const d = s.docs[0];
  return normalizzaGiornata(d.id, d.data() as Partial<Giornata>, IMPOSTAZIONI_DEFAULT);
}

/** Nuova giornata: impostazioni dell'utente + "ho adesso" = riserva dell'ultima giornata salvata. */
export async function nuovaGiornata(uid: string, data: string, imp: Impostazioni): Promise<Giornata> {
  let precedente: Giornata | null = null;
  try {
    precedente = await giornataPrecedente(uid, data);
  } catch {
    precedente = null; // offline senza cache: si parte senza riserva concatenata
  }
  return normalizzaGiornata(
    data,
    {
      hoAdesso: precedente ? precedente.riserva : null,
      hoAdessoDaGiornata: precedente ? precedente.data : null,
      parametri: imp.rinfreschi,
    },
    imp,
  );
}

export async function eliminaGiornata(uid: string, data: string) {
  await deleteDoc(refGiornata(uid, data));
}

export async function salvaPreferito(uid: string, p: Preferito) {
  await conContatore(uid, null, (b) =>
    b.set(doc(refPreferiti(uid), p.id), { nome: p.nome, grammi: p.grammi, aggiornato: serverTimestamp() }),
  );
}

export async function eliminaPreferito(uid: string, id: string) {
  await deleteDoc(doc(refPreferiti(uid), id));
}

/** Cancella tutti i dati dell'utente (prima di eliminare l'account). */
export async function eliminaTuttiIDati(uid: string) {
  for (const col of [refGiornate(uid), refPreferiti(uid)]) {
    // a blocchi: un batch accetta al massimo 500 operazioni
    for (;;) {
      const s = await getDocs(query(col, limit(400)));
      if (s.empty) break;
      const b = writeBatch(db);
      s.docs.forEach((d) => b.delete(d.ref));
      await b.commit();
    }
  }
  // libera il posto: documento utente, iscrizione e contatore insieme (le regole lo verificano)
  if ((await getDoc(refIscritto(uid))).exists()) {
    const b = writeBatch(db);
    b.delete(refUtente(uid));
    b.delete(refIscritto(uid));
    b.update(refContatoreUtenti, { n: increment(-1) });
    await b.commit();
  } else {
    await deleteDoc(refUtente(uid));
  }
}

export function nuovoId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
