import { ArrowLeft, Check, PartyPopper, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { Caricamento, Divisione, g, pct } from "../components/ui";
import { useAuth } from "../lib/auth";
import { calcolaDiretto } from "../lib/calcolo";
import { oggi } from "../lib/dati";
import { useGiornata, useImpostazioni } from "../lib/hooks";

export default function Cucina() {
  const uid = useAuth().utente!.uid;
  const { impostazioni, pronte } = useImpostazioni(uid);
  const { giornata, aggiorna } = useGiornata(uid, oggi(), impostazioni, pronte, true);
  const parametri = impostazioni.rinfreschi;
  const r = useMemo(() => (giornata ? calcolaDiretto({ ...giornata, parametri }) : null), [giornata, parametri]);
  const [passo, setPasso] = useState<number | null>(null);

  // schermo sempre acceso mentre si cucina (dove il browser lo permette)
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => void lock?.release().catch(() => {});
  }, []);

  if (!giornata || !r) return <Caricamento />;

  const n = r.rinfreschi.length;
  const fatti = Array.from({ length: n }, (_, i) => Boolean(giornata.fatti[i]));
  const primoDaFare = fatti.findIndex((f) => !f);
  const attuale = passo ?? (primoDaFare === -1 ? n : primoDaFare);
  const segna = (i: number, valore: boolean) => {
    const nuovi = [...fatti];
    nuovi[i] = valore;
    aggiorna({ fatti: nuovi });
  };

  if (r.totaleImpasti === 0 && r.partenza <= 0) {
    return (
      <div className="cucina">
        <div className="scheda cucina-scheda">
          <h1>Prima scrivi gli impasti</h1>
          <p className="muted">La modalità cucina ti guida nei rinfreschi di oggi: serve sapere quanta pasta madre ti occorre.</p>
          <Link to="/" className="btn btn-primario">Vai a Oggi</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cucina">
      <div className="intestazione-pagina">
        <Link to="/" className="btn btn-tenue"><ArrowLeft size={18} /> Torna a Oggi</Link>
        <button className="btn btn-tenue" onClick={() => { aggiorna({ fatti: [] }); setPasso(0); }}>
          <RotateCcw size={16} /> Ricomincia
        </button>
      </div>

      <div className="passi" aria-hidden>
        {Array.from({ length: n + 1 }, (_, i) => (
          <span key={i} className={i === attuale ? "attivo" : i < n && fatti[i] ? "fatto" : ""} />
        ))}
      </div>

      {attuale < n ? (
        <div className="scheda cucina-scheda">
          <div className="sopratitolo">Passo {attuale + 1} di {n + 1}</div>
          <h1>{attuale + 1}° rinfresco</h1>
          {attuale > 0 && <p className="muted">Usa tutta la pasta madre del rinfresco precedente.</p>}
          <div className="grande">
            {r.rinfreschi[attuale].scarto > 0 && (
              <>
                <div className="peso"><span>Prendi</span><strong className="num">{r.rinfreschi[attuale].presa}<small> g</small></strong></div>
                <div className="peso scarto">
                  <span>Togli lo scarto <small className="muted">({pct(r.rinfreschi[attuale].percentualeScarto)})</small></span>
                  <strong className="num">{r.rinfreschi[attuale].scarto}<small> g</small></strong>
                </div>
              </>
            )}
            <div className="peso"><span>{r.rinfreschi[attuale].scarto > 0 ? "Rinfresca" : "Pasta madre"}</span><strong className="num">{r.rinfreschi[attuale].pastaMadre}<small> g</small></strong></div>
            <div className="peso"><span>Farina</span><strong className="num">{r.rinfreschi[attuale].farina}<small> g</small></strong></div>
            <div className="peso">
              <span>Acqua <small className="muted">({pct(r.rinfreschi[attuale].percentualeAcqua)})</small></span>
              <strong className="num">{r.rinfreschi[attuale].acqua}<small> g</small></strong>
            </div>
            <div className="peso totale"><span>Otterrai</span><strong className="num">{r.rinfreschi[attuale].totale}<small> g</small></strong></div>
          </div>
          <div className="cucina-nav">
            <button className="btn btn-secondario" disabled={attuale === 0} onClick={() => setPasso(attuale - 1)}>
              Indietro
            </button>
            {fatti[attuale] ? (
              <button className="btn btn-secondario" onClick={() => segna(attuale, false)}>Segna come da fare</button>
            ) : null}
            <button className="btn btn-primario" onClick={() => { segna(attuale, true); setPasso(attuale + 1); }}>
              <Check size={18} /> Fatto
            </button>
          </div>
        </div>
      ) : (
        <div className="scheda cucina-scheda">
          <div className="sopratitolo">Ultimo passo</div>
          <h1><PartyPopper size={28} style={{ verticalAlign: "-4px" }} /> Dividi la pasta madre</h1>
          <p className="muted">Hai {g(r.ottenuto)} di pasta madre pronta.</p>
          <div style={{ textAlign: "left", margin: "16px 0 20px" }}>
            <Divisione impasti={r.totaleImpasti} riserva={giornata.riserva} avanzo={r.avanzo} totale={r.ottenuto} />
          </div>
          <p className="muted piccolo">Metti la riserva a temperatura ambiente: domani la troverai già scritta in "Pasta madre che ho adesso".</p>
          <div className="cucina-nav">
            <button className="btn btn-secondario" onClick={() => setPasso(n - 1)}>Indietro</button>
            <Link to="/" className="btn btn-primario">Fine</Link>
          </div>
        </div>
      )}
    </div>
  );
}
