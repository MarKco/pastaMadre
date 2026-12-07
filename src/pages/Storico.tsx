import { ArrowLeft, CalendarDays, Copy, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Caricamento, Calendario, Divisione, ElencoRinfreschi, g, pct, numero } from "../components/ui";
import { useAuth } from "../lib/auth";
import { calcolaDiretto } from "../lib/calcolo";
import { dataLeggibile, eliminaGiornata, nuovoId, oggi, salvaGiornata } from "../lib/dati";
import { traccia, useGiornata, useImpostazioni, useStorico } from "../lib/hooks";

export function Storico() {
  const uid = useAuth().utente!.uid;
  const giornate = useStorico(uid);
  if (!giornate) return <Caricamento />;
  return (
    <>
      <div className="intestazione-pagina">
        <div>
          <div className="sopratitolo">Storico</div>
          <h1 style={{ marginBottom: 4 }}>Le tue giornate</h1>
          <p className="muted">Ogni giornata si salva da sola. Aprila per rivederla o rifarla uguale oggi.</p>
        </div>
      </div>
      {giornate.length === 0 ? (
        <div className="scheda" style={{ textAlign: "center" }}>
          <span className="icona-tondo" style={{ margin: "0 auto 10px" }}><CalendarDays size={18} /></span>
          <p>Ancora nessuna giornata salvata.</p>
          <Link to="/" className="btn btn-primario">Inizia da oggi</Link>
        </div>
      ) : (
        <div className="lista-storico">
          {giornate.map((gg) => (
            <Link key={gg.data} to={`/storico/${gg.data}`} className="voce-storico">
              <Calendario data={gg.data} />
              <div className="dettagli">
                <strong>{gg.data === oggi() ? "Oggi" : dataLeggibile(gg.data, gg.data.slice(0, 4) !== oggi().slice(0, 4))}</strong>
                <span>
                  {gg.riepilogo.numeroImpasti === 0
                    ? "Nessun impasto"
                    : `${gg.riepilogo.numeroImpasti} ${gg.riepilogo.numeroImpasti === 1 ? "impasto" : "impasti"} · ${g(gg.riepilogo.totaleImpasti)}`}
                  {" · riserva "}
                  {g(gg.riserva)}
                </span>
              </div>
              <div className="partenza">
                {g(gg.riepilogo.partenza)}
                <small>di partenza</small>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export function GiornataPassata() {
  const uid = useAuth().utente!.uid;
  const { data = "" } = useParams();
  const naviga = useNavigate();
  const { impostazioni, pronte } = useImpostazioni(uid);
  const { giornata, esiste } = useGiornata(uid, data, impostazioni, pronte, false);
  const r = useMemo(() => (giornata ? calcolaDiretto(giornata) : null), [giornata]);
  const [chiedi, setChiedi] = useState<null | "rifai" | "elimina">(null);
  const eOggi = data === oggi();

  if (esiste === false)
    return (
      <div className="scheda">
        <p>Questa giornata non c'è più.</p>
        <Link to="/storico" className="btn btn-secondario">Torna allo storico</Link>
      </div>
    );
  if (!giornata || !r) return <Caricamento />;

  const rifai = async () => {
    await traccia(
      salvaGiornata(uid, {
        ...giornata,
        data: oggi(),
        impasti: giornata.impasti.map((i) => ({ ...i, id: nuovoId() })),
        parametri: impostazioni.rinfreschi,
        fatti: [],
        hoAdesso: null,
        hoAdessoDaGiornata: null,
      }),
    ).catch(() => {});
    naviga("/");
  };
  const elimina = async () => {
    naviga("/storico");
    await traccia(eliminaGiornata(uid, data)).catch(() => {});
  };

  return (
    <>
      <div className="intestazione-pagina">
        <div>
          <Link to="/storico" className="btn btn-tenue" style={{ marginLeft: -10 }}><ArrowLeft size={18} /> Storico</Link>
          <h1 style={{ margin: "6px 0 0" }}>{eOggi ? "Oggi" : dataLeggibile(data)}</h1>
        </div>
        <div className="azioni">
          {eOggi ? (
            <Link to="/" className="btn btn-primario">Modifica</Link>
          ) : (
            <button className="btn btn-primario" onClick={() => setChiedi("rifai")}><Copy size={18} /> Rifai uguale oggi</button>
          )}
          <button className="btn btn-secondario" onClick={() => setChiedi("elimina")}><Trash2 size={18} /> Elimina</button>
        </div>
      </div>

      {chiedi && (
        <div className="conferma" style={{ marginBottom: 20 }}>
          <strong>
            {chiedi === "rifai"
              ? "Gli impasti, la riserva e il margine di questa giornata sostituiranno quelli di oggi. Continuo?"
              : "Elimino questa giornata dallo storico? Non si potrà recuperare."}
          </strong>
          <div className="azioni">
            <button className={`btn ${chiedi === "elimina" ? "btn-pericolo" : "btn-primario"}`} onClick={chiedi === "rifai" ? rifai : elimina}>
              {chiedi === "rifai" ? "Sì, rifai oggi" : "Sì, elimina"}
            </button>
            <button className="btn btn-secondario" onClick={() => setChiedi(null)}>Annulla</button>
          </div>
        </div>
      )}

      <div className="griglia">
        <div className="colonna">
          <section className="risultato">
            <div className="etichetta-risultato">Pasta madre di partenza</div>
            <div className="numero-grande">{numero(r.partenza)}<small>g</small></div>
            <p>Obiettivo {g(r.obiettivo)} · ottenuti {g(r.ottenuto)}</p>
          </section>
          <section className="scheda">
            <h2>Impasti</h2>
            {giornata.impasti.length === 0 ? (
              <p className="muted">Nessun impasto.</p>
            ) : (
              <div className="divisione">
                {giornata.impasti.map((i) => (
                  <div className="divisione-riga" key={i.id}><span>{i.nome || "Senza nome"}</span><span className="num">{g(i.grammi)}</span></div>
                ))}
                <div className="divisione-riga"><span>Totale</span><span className="num">{g(r.totaleImpasti)}</span></div>
              </div>
            )}
            <p className="muted piccolo" style={{ marginTop: 10, marginBottom: 0 }}>
              Riserva {g(giornata.riserva)} · margine {pct(giornata.margine)}
              {giornata.hoAdesso !== null && ` · avevo ${g(giornata.hoAdesso)}`}
            </p>
          </section>
        </div>
        <div className="colonna">
          <section className="scheda">
            <h2>Rinfreschi</h2>
            <ElencoRinfreschi righe={r.rinfreschi} fatti={giornata.fatti} />
          </section>
          <section className="scheda">
            <h2>Divisione</h2>
            <Divisione impasti={r.totaleImpasti} riserva={giornata.riserva} avanzo={r.avanzo} totale={r.ottenuto} />
          </section>
        </div>
      </div>
    </>
  );
}
