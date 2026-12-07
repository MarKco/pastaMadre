import { onSnapshot, orderBy, query, limit as qLimit } from "firebase/firestore";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  IMPOSTAZIONI_DEFAULT,
  normalizzaGiornata,
  normalizzaImpostazioni,
  nuovaGiornata,
  refGiornata,
  refGiornate,
  refPreferiti,
  refUtente,
  salvaGiornata,
  type Giornata,
  type Impostazioni,
  type Preferito,
} from "./dati";

// ------------------------------------------------------------------ stato del salvataggio

export type StatoSalvataggio = "salvato" | "in-corso" | "offline" | "errore";

let inSospeso = 0;
let ultimoErrore = false;
const ascoltatori = new Set<() => void>();
const notifica = () => ascoltatori.forEach((f) => f());

/** Avvolge una scrittura su Firestore per mostrare lo stato del salvataggio. */
export async function traccia<T>(p: Promise<T>): Promise<T> {
  inSospeso++;
  ultimoErrore = false;
  notifica();
  try {
    return await p;
  } catch (e) {
    ultimoErrore = true;
    throw e;
  } finally {
    inSospeso--;
    notifica();
  }
}

export function useOnline() {
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const su = () => setOnline(true);
    const giu = () => setOnline(false);
    window.addEventListener("online", su);
    window.addEventListener("offline", giu);
    return () => {
      window.removeEventListener("online", su);
      window.removeEventListener("offline", giu);
    };
  }, []);
  return online;
}

export function useStatoSalvataggio(): StatoSalvataggio {
  const online = useOnline();
  const [, forza] = useState(0);
  useEffect(() => {
    const f = () => forza((n) => n + 1);
    ascoltatori.add(f);
    return () => void ascoltatori.delete(f);
  }, []);
  if (ultimoErrore) return "errore";
  if (inSospeso > 0) return online ? "in-corso" : "offline";
  return "salvato";
}

// ------------------------------------------------------------------ impostazioni

export function useImpostazioni(uid: string) {
  const [imp, setImp] = useState<Impostazioni>(IMPOSTAZIONI_DEFAULT);
  const [pronte, setPronte] = useState(false);
  useEffect(
    () =>
      onSnapshot(
        refUtente(uid),
        (s) => {
          setImp(normalizzaImpostazioni(s.data() as Partial<Impostazioni> | undefined));
          setPronte(true);
        },
        () => setPronte(true),
      ),
    [uid],
  );
  return { impostazioni: imp, pronte };
}

// ------------------------------------------------------------------ giornata (salvataggio automatico)

const RITARDO_SALVATAGGIO = 1200;

export function useGiornata(uid: string, data: string, imp: Impostazioni, impPronte: boolean, creaSeManca: boolean) {
  const [giornata, setGiornata] = useState<Giornata | null>(null);
  const [esiste, setEsiste] = useState<boolean | null>(null);
  const timer = useRef<number | undefined>();
  const ultimaModifica = useRef(0);
  const bozza = useRef<Giornata | null>(null);
  const creazione = useRef(false);

  useEffect(() => {
    setGiornata(null);
    setEsiste(null);
    creazione.current = false;
    if (!impPronte) return;
    return onSnapshot(refGiornata(uid, data), async (s) => {
      if (s.exists()) {
        setEsiste(true);
        // non sovrascrivere ciò che si sta scrivendo adesso
        if (s.metadata.hasPendingWrites || Date.now() - ultimaModifica.current < 2500) return;
        const g = normalizzaGiornata(data, s.data() as Partial<Giornata>, imp);
        bozza.current = g;
        setGiornata(g);
      } else {
        setEsiste(false);
        if (!creaSeManca || creazione.current) return;
        creazione.current = true;
        const g = await nuovaGiornata(uid, data, imp);
        bozza.current = g;
        setGiornata(g);
      }
    });
    // imp volutamente fuori dalle dipendenze: si legge solo alla creazione della giornata
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, data, impPronte, creaSeManca]);

  const scriviOra = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    if (bozza.current) traccia(salvaGiornata(uid, bozza.current)).catch(() => {});
  }, [uid]);

  const aggiorna = useCallback(
    (modifica: Partial<Giornata> | ((g: Giornata) => Partial<Giornata>)) => {
      setGiornata((g) => {
        if (!g) return g;
        const nuova = { ...g, ...(typeof modifica === "function" ? modifica(g) : modifica) };
        bozza.current = nuova;
        return nuova;
      });
      ultimaModifica.current = Date.now();
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(scriviOra, RITARDO_SALVATAGGIO);
    },
    [scriviOra],
  );

  // salva subito se si cambia pagina o si chiude la scheda
  useEffect(() => {
    const prima = () => timer.current !== undefined && scriviOra();
    window.addEventListener("pagehide", prima);
    return () => {
      window.removeEventListener("pagehide", prima);
      if (timer.current !== undefined) scriviOra();
    };
  }, [scriviOra]);

  return { giornata, esiste, aggiorna, salvaSubito: scriviOra };
}

// ------------------------------------------------------------------ storico e preferiti

export function useStorico(uid: string, quante = 120) {
  const [giornate, setGiornate] = useState<Giornata[] | null>(null);
  useEffect(
    () =>
      onSnapshot(query(refGiornate(uid), orderBy("data", "desc"), qLimit(quante)), (s) =>
        setGiornate(s.docs.map((d) => normalizzaGiornata(d.id, d.data() as Partial<Giornata>, IMPOSTAZIONI_DEFAULT))),
      ),
    [uid, quante],
  );
  return giornate;
}

export function usePreferiti(uid: string) {
  const [preferiti, setPreferiti] = useState<Preferito[] | null>(null);
  useEffect(
    () =>
      onSnapshot(query(refPreferiti(uid), orderBy("nome")), (s) =>
        setPreferiti(s.docs.map((d) => ({ id: d.id, nome: String(d.get("nome") ?? ""), grammi: Number(d.get("grammi") ?? 0) }))),
      ),
    [uid],
  );
  return preferiti;
}

// ------------------------------------------------------------------ tema

export type Tema = "auto" | "chiaro" | "scuro";
const CHIAVE_TEMA = "pastamadre.tema";

function leggiTema(): Tema {
  try {
    const t = localStorage.getItem(CHIAVE_TEMA);
    return t === "chiaro" || t === "scuro" ? t : "auto";
  } catch {
    return "auto";
  }
}

export function applicaTema(t: Tema) {
  const root = document.documentElement;
  if (t === "auto") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", t === "scuro" ? "dark" : "light");
}

export function useTema(): [Tema, (t: Tema) => void] {
  const [tema, setTema] = useState<Tema>(leggiTema);
  const cambia = useCallback((t: Tema) => {
    setTema(t);
    applicaTema(t);
    try {
      localStorage.setItem(CHIAVE_TEMA, t);
    } catch {
      /* niente */
    }
  }, []);
  return [tema, cambia];
}

applicaTema(leggiTema());

// ------------------------------------------------------------------ stato locale persistente (per dispositivo)

export function useLocale<T>(chiave: string, iniziale: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => {
    try {
      const s = localStorage.getItem(chiave);
      return s ? { ...iniziale, ...JSON.parse(s) } : iniziale;
    } catch {
      return iniziale;
    }
  });
  const imposta = useCallback(
    (nuovo: T) => {
      setV(nuovo);
      try {
        localStorage.setItem(chiave, JSON.stringify(nuovo));
      } catch {
        /* niente */
      }
    },
    [chiave],
  );
  return [v, imposta];
}
