import { describe, expect, it } from "vitest";
import {
  RINFRESCHI_DEFAULT,
  calcolaDiretto,
  calcolaInverso,
  moltiplicatoreTotale,
  perEccesso,
} from "../src/lib/calcolo";

// Casi di prova di SPECIFICHE.md §4: devono coincidere con il foglio di calcolo.
const P = RINFRESCHI_DEFAULT;
const righe = (r: ReturnType<typeof calcolaDiretto>) => r.rinfreschi.map((x) => [x.pastaMadre, x.farina, x.acqua, x.totale]);

describe("calcolo diretto (SPECIFICHE §4)", () => {
  it("moltiplicatore totale 11,313334", () => {
    expect(moltiplicatoreTotale(P)).toBeCloseTo(11.313334, 6);
  });

  it.each([
    ["A", [1450], 300, 0.03, 1803, 160, [[160, 144, 51, 355], [355, 320, 128, 803], [803, 723, 290, 1816]], 66],
    ["B", [1490], 300, 0.03, 1844, 163, [[163, 147, 52, 362], [362, 326, 131, 819], [819, 738, 296, 1853]], 63],
    ["C", [1450, 600, 350], 250, 0.03, 2730, 242, [[242, 218, 77, 537], [537, 484, 194, 1215], [1215, 1094, 438, 2747]], 97],
    ["D", [], 300, 0.03, 309, 28, [[28, 26, 10, 64], [64, 58, 24, 146], [146, 132, 53, 331]], 31],
    ["E", [1450], 300, 0, 1750, 155, [[155, 140, 49, 344], [344, 310, 124, 778], [778, 701, 281, 1760]], 10],
  ])("caso %s", (_n, impasti, riserva, margine, obiettivo, partenza, attese, avanzo) => {
    const r = calcolaDiretto({
      impasti: (impasti as number[]).map((g) => ({ grammi: g })),
      riserva: riserva as number,
      margine: margine as number,
      hoAdesso: null,
      parametri: P,
    });
    expect(r.obiettivo).toBe(obiettivo);
    expect(r.partenza).toBe(partenza);
    expect(righe(r)).toEqual(attese);
    expect(r.avanzo).toBe(avanzo);
    expect(r.ottenuto).toBeGreaterThanOrEqual(r.obiettivo);
  });

  it("capacità di domani con riserva 300 e margine 3%: 2995", () => {
    const r = calcolaDiretto({ impasti: [], riserva: 300, margine: 0.03, hoAdesso: null, parametri: P });
    expect(r.capacitaDomani).toBe(2995);
  });

  it("controllo 'ho adesso'", () => {
    const base = { impasti: [{ grammi: 1450 }], riserva: 300, margine: 0.03, parametri: P };
    expect(calcolaDiretto({ ...base, hoAdesso: null }).controllo).toBeNull();
    expect(calcolaDiretto({ ...base, hoAdesso: 200 }).controllo).toEqual({ basta: true, differenza: 40 });
    expect(calcolaDiretto({ ...base, hoAdesso: 150 }).controllo).toEqual({ basta: false, differenza: 10 });
  });
});

describe("calcolo inverso (SPECIFICHE §4)", () => {
  it("158 g → 1800 g, disponibili 1447 g", () => {
    const r = calcolaInverso({ partenza: 158, riserva: 300, margine: 0.03, parametri: P });
    expect(r.rinfreschi.map((x) => [x.pastaMadre, x.farina, x.acqua, x.totale])).toEqual([
      [158, 143, 51, 352],
      [352, 317, 127, 796],
      [796, 717, 287, 1800],
    ]);
    expect(r.ottenuto).toBe(1800);
    expect(r.disponibile).toBe(1447);
    expect(r.avanzo).toBe(53);
    expect(r.bastaPerRiserva).toBe(true);
  });

  it("non basta nemmeno per la riserva", () => {
    const r = calcolaInverso({ partenza: 10, riserva: 300, margine: 0.03, parametri: P });
    expect(r.disponibile).toBe(0);
    expect(r.bastaPerRiserva).toBe(false);
  });
});

describe("numero di rinfreschi variabile", () => {
  it.each([1, 2, 4, 5])("con %i rinfreschi l'ottenuto copre sempre l'obiettivo", (n) => {
    const parametri = Array.from({ length: n }, (_, i) => ({ farina: 90 + i * 5, acqua: 0.35 + i * 0.03 }));
    for (const g of [0, 1, 99, 1450, 2400, 9999]) {
      const r = calcolaDiretto({ impasti: [{ grammi: g }], riserva: 300, margine: 0.03, hoAdesso: null, parametri });
      expect(r.rinfreschi).toHaveLength(n);
      expect(r.ottenuto).toBeGreaterThanOrEqual(r.obiettivo);
      // partenza minima: con un grammo in meno non basterebbe (salvo arrotondamenti a favore)
      expect(r.partenza).toBe(perEccesso(r.obiettivo / r.moltiplicatore));
    }
  });

  it("2 rinfreschi: 100 g di partenza", () => {
    const r = calcolaInverso({ partenza: 100, riserva: 0, margine: 0, parametri: [{ farina: 90, acqua: 0.35 }, { farina: 90, acqua: 0.4 }] });
    expect(r.rinfreschi.map((x) => x.totale)).toEqual([222, 502]);
  });

  it("input sporchi non rompono il calcolo", () => {
    const r = calcolaDiretto({
      impasti: [{ grammi: NaN }, { grammi: -5 }, { grammi: 100 }],
      riserva: -1,
      margine: NaN,
      hoAdesso: null,
      parametri: P,
    });
    expect(r.totaleImpasti).toBe(100);
    expect(r.obiettivo).toBe(100);
  });
});
