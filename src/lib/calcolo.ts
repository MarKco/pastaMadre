/**
 * Motore di calcolo dei rinfreschi. Stesse regole del foglio di calcolo (vedi SPECIFICHE.md §3),
 * generalizzate a un numero variabile di rinfreschi.
 *
 * Tutti i grammi sono interi; farina, acqua, obiettivo e partenza si arrotondano PER ECCESSO,
 * così la pasta madre ottenuta non è mai meno di quella che serve.
 */

export interface ParametriRinfresco {
  /** grammi di farina ogni 100 g di pasta madre */
  farina: number;
  /** acqua come frazione della farina (0.35 = 35%) */
  acqua: number;
  /**
   * scarto prima del rinfresco, come frazione della pasta madre presa (0.05 = 5%):
   * la parte che si perde nell'acqua o si secca in alto e si toglie. Assente = 0.
   */
  scarto?: number;
}

export interface Impasto {
  id: string;
  nome: string;
  grammi: number;
}

export interface RigaRinfresco {
  numero: number;
  /** pasta madre presa (dal rinfresco prima, o quella di partenza) */
  presa: number;
  /** grammi da scartare prima di rinfrescare */
  scarto: number;
  percentualeScarto: number;
  /** pasta madre che si rinfresca davvero (presa − scarto) */
  pastaMadre: number;
  farina: number;
  acqua: number;
  percentualeAcqua: number;
  totale: number;
}

export interface RisultatoDiretto {
  totaleImpasti: number;
  obiettivo: number;
  partenza: number;
  moltiplicatore: number;
  rinfreschi: RigaRinfresco[];
  ottenuto: number;
  avanzo: number;
  /** null se "ho adesso" non è indicato */
  controllo: null | { basta: boolean; differenza: number };
  /** grammi impastabili al massimo domani con la riserva di oggi (approssimato) */
  capacitaDomani: number;
}

export interface RisultatoInverso {
  rinfreschi: RigaRinfresco[];
  ottenuto: number;
  disponibile: number;
  avanzo: number;
  bastaPerRiserva: boolean;
}

export const RINFRESCHI_DEFAULT: ParametriRinfresco[] = [
  { farina: 90, acqua: 0.35 },
  { farina: 90, acqua: 0.4 },
  { farina: 90, acqua: 0.4 },
];
export const RINFRESCO_NUOVO: ParametriRinfresco = { farina: 90, acqua: 0.4, scarto: 0 };
export const MAX_SCARTO = 0.5;
export const MIN_RINFRESCHI = 1;
export const MAX_RINFRESCHI = 5;
export const RISERVA_DEFAULT = 300;
export const MARGINE_DEFAULT = 0.03;

const EPS = 1e-9;

/** Arrotonda per eccesso ignorando gli errori di virgola mobile (160 × 0,9 = 144,00000000000003 → 144). */
export function perEccesso(x: number): number {
  return Math.ceil(x - EPS);
}

/** Arrotonda per difetto ignorando gli errori di virgola mobile. */
export function perDifetto(x: number): number {
  return Math.floor(x + EPS);
}

function numero(x: unknown): number {
  const n = typeof x === "number" ? x : Number(x);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const scartoDi = (p: ParametriRinfresco) => Math.min(MAX_SCARTO, numero(p.scarto));

export function moltiplicatoreRinfresco(p: ParametriRinfresco): number {
  return (1 - scartoDi(p)) * (1 + (numero(p.farina) / 100) * (1 + numero(p.acqua)));
}

export function moltiplicatoreTotale(parametri: ParametriRinfresco[]): number {
  return parametri.reduce((m, p) => m * moltiplicatoreRinfresco(p), 1);
}

export function catena(partenza: number, parametri: ParametriRinfresco[]): RigaRinfresco[] {
  const righe: RigaRinfresco[] = [];
  let presa = Math.max(0, Math.round(numero(partenza)));
  parametri.forEach((p, i) => {
    // lo scarto si arrotonda per eccesso: meglio contare un grammo perso in più che uno in meno
    const scarto = Math.min(presa, perEccesso(presa * scartoDi(p)));
    const pm = presa - scarto;
    const farina = perEccesso((pm * numero(p.farina)) / 100);
    const acqua = perEccesso(farina * numero(p.acqua));
    const totale = pm + farina + acqua;
    righe.push({
      numero: i + 1,
      presa,
      scarto,
      percentualeScarto: scartoDi(p),
      pastaMadre: pm,
      farina,
      acqua,
      percentualeAcqua: numero(p.acqua),
      totale,
    });
    presa = totale;
  });
  return righe;
}

export function calcolaDiretto(input: {
  impasti: Pick<Impasto, "grammi">[];
  riserva: number;
  margine: number;
  hoAdesso: number | null;
  parametri: ParametriRinfresco[];
}): RisultatoDiretto {
  const totaleImpasti = input.impasti.reduce((s, i) => s + numero(i.grammi), 0);
  const riserva = numero(input.riserva);
  const margine = numero(input.margine);
  const M = moltiplicatoreTotale(input.parametri);

  const obiettivo = perEccesso((totaleImpasti + riserva) * (1 + margine));
  let partenza = M > 0 ? perEccesso(obiettivo / M) : 0;
  let rinfreschi = catena(partenza, input.parametri);
  // con lo scarto (sottratto e arrotondato per eccesso) può mancare qualche grammo: si aggiunge finché basta
  for (let i = 0; M > 0 && i < 1000 && rinfreschi.length && rinfreschi[rinfreschi.length - 1].totale < obiettivo; i++) {
    partenza++;
    rinfreschi = catena(partenza, input.parametri);
  }
  const ottenuto = rinfreschi.length ? rinfreschi[rinfreschi.length - 1].totale : partenza;
  const avanzo = ottenuto - totaleImpasti - riserva;

  const ho = input.hoAdesso;
  const controllo =
    ho === null || ho === undefined || Number.isNaN(ho)
      ? null
      : { basta: ho >= partenza, differenza: Math.abs(ho - partenza) };

  const capacitaDomani = Math.max(0, perDifetto((riserva * M) / (1 + margine) - riserva));

  return { totaleImpasti, obiettivo, partenza, moltiplicatore: M, rinfreschi, ottenuto, avanzo, controllo, capacitaDomani };
}

export function calcolaInverso(input: {
  partenza: number;
  riserva: number;
  margine: number;
  parametri: ParametriRinfresco[];
}): RisultatoInverso {
  const riserva = numero(input.riserva);
  const margine = numero(input.margine);
  const rinfreschi = catena(input.partenza, input.parametri);
  const ottenuto = rinfreschi.length ? rinfreschi[rinfreschi.length - 1].totale : numero(input.partenza);
  const disponibile = Math.max(0, perDifetto(ottenuto / (1 + margine) - riserva));
  return {
    rinfreschi,
    ottenuto,
    disponibile,
    avanzo: ottenuto - riserva - disponibile,
    bastaPerRiserva: ottenuto / (1 + margine) >= riserva,
  };
}
