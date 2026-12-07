import { AlertTriangle, CheckCircle2, CloudOff, Loader2, Check, Info } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { RigaRinfresco } from "../lib/calcolo";
import { limiteRaggiunto, maxScrittureGiorno } from "../lib/dati";
import { useStatoSalvataggio } from "../lib/hooks";

const FORMATO = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0, useGrouping: "always" } as unknown as Intl.NumberFormatOptions);
/** 1816 → "1.816" (in italiano di base i numeri di 4 cifre non avrebbero il punto: lo vogliamo, come nel foglio di calcolo) */
export const numero = (n: number) => FORMATO.format(Math.round(n));
export const g = (n: number) => `${numero(n)} g`;
export const pct = (f: number) => `${Math.round(f * 1000) / 10}%`.replace(".", ",");

// ------------------------------------------------------------------ campi numerici

/** Campo grammi: accetta solo interi ≥ 0, vuoto = null. */
export function InputGrammi(props: {
  valore: number | null;
  onChange: (v: number | null) => void;
  etichetta?: string;
  nascondiEtichetta?: boolean;
  placeholder?: string;
  max?: number;
  id?: string;
}) {
  const { valore, onChange, max = 100000 } = props;
  const [testo, setTesto] = useState(valore === null ? "" : String(valore));
  useEffect(() => {
    const attuale = testo === "" ? null : Number(testo);
    if (attuale !== valore) setTesto(valore === null ? "" : String(valore));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valore]);
  return (
    <label className="input-unita">
      {props.etichetta && <span className={props.nascondiEtichetta ? "sr-only" : "etichetta"}>{props.etichetta}</span>}
      <input
        id={props.id}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        placeholder={props.placeholder ?? "0"}
        value={testo}
        onChange={(e) => {
          const pulito = e.target.value.replace(/[^\d]/g, "").slice(0, 6);
          setTesto(pulito);
          onChange(pulito === "" ? null : Math.min(max, Number(pulito)));
        }}
      />
      <span className="unita">g</span>
    </label>
  );
}

/** Campo percentuale: mostra 35, salva 0.35. */
export function InputPercentuale(props: { valore: number; onChange: (v: number) => void; etichetta: string; nascondiEtichetta?: boolean }) {
  const daFrazione = (f: number) => String(Math.round(f * 1000) / 10).replace(".", ",");
  const [testo, setTesto] = useState(daFrazione(props.valore));
  useEffect(() => {
    const attuale = Number(testo.replace(",", ".")) / 100;
    if (Math.abs(attuale - props.valore) > 1e-9) setTesto(daFrazione(props.valore));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.valore]);
  return (
    <label className="input-unita">
      <span className={props.nascondiEtichetta ? "sr-only" : "etichetta"}>{props.etichetta}</span>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={testo}
        onChange={(e) => {
          const pulito = e.target.value.replace(/[^\d,.]/g, "").slice(0, 5);
          setTesto(pulito);
          const n = Number(pulito.replace(",", "."));
          if (Number.isFinite(n)) props.onChange(Math.min(100, Math.max(0, n)) / 100);
        }}
      />
      <span className="unita">%</span>
    </label>
  );
}

// ------------------------------------------------------------------ rinfreschi

export function ElencoRinfreschi({ righe, fatti }: { righe: RigaRinfresco[]; fatti?: boolean[] }) {
  return (
    <div className="rinfreschi">
      {righe.map((r) => (
        <div key={r.numero} className={`rinfresco ${fatti?.[r.numero - 1] ? "fatto" : ""}`}>
          <div className="pallino" aria-hidden>
            {fatti?.[r.numero - 1] ? <Check size={20} /> : `${r.numero}°`}
          </div>
          <div className="rinfresco-corpo">
            <div className="rinfresco-titolo">
              <span>{r.numero}° rinfresco</span>
              <span className="num">→ {g(r.totale)}</span>
            </div>
            {r.scarto > 0 && (
              <div className="scarto-riga">
                Prendi {g(r.presa)}, togli <strong>{g(r.scarto)}</strong> di scarto ({pct(r.percentualeScarto)}) e rinfresca il resto:
              </div>
            )}
            <div className="pesate">
              <div className="pesata">
                <div className="nome">Pasta madre</div>
                <div className="valore">{g(r.pastaMadre)}</div>
              </div>
              <div className="pesata">
                <div className="nome">Farina</div>
                <div className="valore">{g(r.farina)}</div>
              </div>
              <div className="pesata">
                <div className="nome">Acqua</div>
                <div className="valore">
                  {g(r.acqua)} <small>{pct(r.percentualeAcqua)}</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Divisione({ impasti, riserva, avanzo, totale }: { impasti: number; riserva: number; avanzo: number; totale: number }) {
  const q = (n: number) => (totale > 0 ? `${Math.max(0, (n / totale) * 100)}%` : "0%");
  return (
    <div className="divisione">
      <div className="barra" aria-hidden>
        <span className="b-impasti" style={{ width: q(impasti) }} />
        <span className="b-riserva" style={{ width: q(riserva) }} />
        <span className="b-avanzo" style={{ width: q(avanzo) }} />
      </div>
      <div className="divisione-riga">
        <span>
          <i className="legenda" style={{ background: "var(--brand)" }} />
          Per gli impasti
        </span>
        <span className="num">{g(impasti)}</span>
      </div>
      <div className="divisione-riga">
        <span>
          <i className="legenda" style={{ background: "var(--accent)" }} />
          Riserva per domani
        </span>
        <span className="num">{g(riserva)}</span>
      </div>
      <div className="divisione-riga">
        <span>
          <i className="legenda" style={{ background: "color-mix(in srgb, var(--muted) 45%, transparent)" }} />
          Avanzo di sicurezza
        </span>
        <span className="num">{g(avanzo)}</span>
      </div>
      <div className="divisione-riga">
        <span>Totale ottenuto</span>
        <span className="num">{g(totale)}</span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ varie

export function Avviso({ tipo, children }: { tipo: "ok" | "attenzione" | "info"; children: ReactNode }) {
  const Icona = tipo === "ok" ? CheckCircle2 : tipo === "attenzione" ? AlertTriangle : Info;
  return (
    <div className={`avviso ${tipo}`} role={tipo === "attenzione" ? "alert" : undefined}>
      <Icona size={18} />
      <div>{children}</div>
    </div>
  );
}

export function StatoSalvataggio() {
  const s = useStatoSalvataggio();
  if (s === "in-corso")
    return (
      <span className="salvataggio" aria-live="polite">
        <Loader2 size={15} className="lievita" /> Salvataggio…
      </span>
    );
  if (s === "offline")
    return (
      <span className="salvataggio offline" aria-live="polite" title="Salvato sul dispositivo: si sincronizza appena torna la rete">
        <CloudOff size={15} /> Senza rete: salvato qui
      </span>
    );
  if (s === "errore")
    return limiteRaggiunto() ? (
      <span className="salvataggio errore" aria-live="polite" title={`Hai fatto ${maxScrittureGiorno()} salvataggi oggi: si riprende domani`}>
        <AlertTriangle size={15} /> Limite di oggi raggiunto
      </span>
    ) : (
      <span className="salvataggio errore" aria-live="polite">
        <AlertTriangle size={15} /> Non salvato
      </span>
    );
  return (
    <span className="salvataggio" aria-live="polite">
      <CheckCircle2 size={15} /> Salvato
    </span>
  );
}

export function Caricamento({ testo = "Un attimo, sta lievitando…" }: { testo?: string }) {
  return (
    <div className="caricamento">
      <div style={{ textAlign: "center" }}>
        <img src={`${import.meta.env.BASE_URL}icona.svg`} alt="" width={56} height={56} className="lievita" />
        <p>{testo}</p>
      </div>
    </div>
  );
}

export function Calendario({ data }: { data: string }) {
  const [a, m, gg] = data.split("-").map(Number);
  const mese = new Date(a, m - 1, gg).toLocaleDateString("it-IT", { month: "short" }).replace(".", "");
  return (
    <div className="calendario" aria-hidden>
      <div className="mese">{mese}</div>
      <div className="giorno">{gg}</div>
    </div>
  );
}
