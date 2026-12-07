import { Download, LogOut, Minus, Monitor, Moon, Plus, RotateCcw, Sun, Trash2, UserRound, Wheat } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Avviso, Caricamento, InputGrammi, InputPercentuale } from "../components/ui";
import { eliminaAccount, esci, messaggioErrore, riconferma, useAuth, usaPassword } from "../lib/auth";
import { MAX_RINFRESCHI, MAX_SCARTO, MIN_RINFRESCHI, RINFRESCO_NUOVO, moltiplicatoreTotale } from "../lib/calcolo";
import { IMPOSTAZIONI_DEFAULT, salvaImpostazioni, type Impostazioni as Imp } from "../lib/dati";
import { traccia, useImpostazioni, useTema, type Tema } from "../lib/hooks";

export default function Impostazioni() {
  const utente = useAuth().utente!;
  const { impostazioni, pronte } = useImpostazioni(utente.uid);
  const [bozza, setBozza] = useState<Imp | null>(null);
  const timer = useRef<number>();
  const [tema, setTema] = useTema();

  useEffect(() => {
    if (pronte && !bozza) setBozza(impostazioni);
  }, [pronte, impostazioni, bozza]);

  if (!bozza) return <Caricamento />;

  const cambia = (nuova: Imp) => {
    setBozza(nuova);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => traccia(salvaImpostazioni(utente.uid, nuova)).catch(() => {}), 600);
  };
  const setRinfresco = (i: number, campi: Partial<Imp["rinfreschi"][number]>) =>
    cambia({ ...bozza, rinfreschi: bozza.rinfreschi.map((r, j) => (j === i ? { ...r, ...campi } : r)) });

  const base = import.meta.env.BASE_URL;

  return (
    <>
      <div className="intestazione-pagina">
        <div>
          <div className="sopratitolo">Impostazioni</div>
          <h1 style={{ marginBottom: 4 }}>Il tuo modo di rinfrescare</h1>
          <p className="muted">Valgono per i calcoli di oggi e dei prossimi giorni. Lo storico tiene quelle usate ogni giorno.</p>
        </div>
      </div>

      <div className="griglia">
        <div className="colonna">
          <section className="scheda">
            <div className="titolo-scheda">
              <span className="icona-tondo"><Wheat size={18} /></span>
              <h2>Rinfreschi</h2>
            </div>
            <div className="azioni" style={{ alignItems: "center", marginBottom: 14 }}>
              <span className="etichetta">Quanti rinfreschi fai al giorno?</span>
              <div className="segmenti" role="group" aria-label="Numero di rinfreschi">
                <button
                  aria-label="Un rinfresco in meno"
                  disabled={bozza.rinfreschi.length <= MIN_RINFRESCHI}
                  onClick={() => cambia({ ...bozza, rinfreschi: bozza.rinfreschi.slice(0, -1) })}
                >
                  <Minus size={16} />
                </button>
                <button className="attivo" aria-live="polite" tabIndex={-1}>{bozza.rinfreschi.length}</button>
                <button
                  aria-label="Un rinfresco in più"
                  disabled={bozza.rinfreschi.length >= MAX_RINFRESCHI}
                  onClick={() => cambia({ ...bozza, rinfreschi: [...bozza.rinfreschi, { ...RINFRESCO_NUOVO }] })}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
            <div className="parametri">
              {bozza.rinfreschi.map((r, i) => (
                <div className="parametro" key={i}>
                  <span className="nome">{i + 1}° rinfresco</span>
                  <label className="campo">
                    <span className="piccolo">Farina ogni 100 g</span>
                    <InputGrammi etichetta={`Farina ogni 100 g, ${i + 1}° rinfresco`} nascondiEtichetta valore={r.farina} max={1000} onChange={(v) => setRinfresco(i, { farina: v ?? 0 })} />
                  </label>
                  <div className="campo">
                    <span className="piccolo">Acqua sulla farina</span>
                    <InputPercentuale etichetta={`Acqua, ${i + 1}° rinfresco`} nascondiEtichetta valore={r.acqua} onChange={(v) => setRinfresco(i, { acqua: v })} />
                  </div>
                  <div className="campo">
                    <span className="piccolo">Scarto prima</span>
                    <InputPercentuale
                      etichetta={`Scarto, ${i + 1}° rinfresco`}
                      nascondiEtichetta
                      valore={r.scarto ?? 0}
                      onChange={(v) => setRinfresco(i, { scarto: Math.min(MAX_SCARTO, v) })}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="muted piccolo" style={{ marginTop: 12 }}>
              In tutto la pasta madre cresce di <strong>{moltiplicatoreTotale(bozza.rinfreschi).toLocaleString("it-IT", { maximumFractionDigits: 2 })} volte</strong>.
              Esempio: 90 g di farina e acqua al 35% fanno diventare 100 g di pasta madre 221,5 g.
            </p>
            <p className="muted piccolo">
              <strong>Scarto</strong>: la parte di pasta madre che si perde prima di rinfrescare (nell'acqua, o la parte secca
              in alto). Il calcolo la toglie e aumenta la pasta madre di partenza. Se usi lo scarto, puoi abbassare il
              margine finale qui sotto. Valori di base: 3 rinfreschi, acqua al 35%, 40% e 40%, nessuno scarto.
            </p>
            <button className="btn btn-tenue" onClick={() => cambia({ ...bozza, rinfreschi: IMPOSTAZIONI_DEFAULT.rinfreschi })}>
              <RotateCcw size={16} /> Torna ai valori di base
            </button>
          </section>

          <section className="scheda">
            <h2>Valori di partenza</h2>
            <p className="muted piccolo">Ogni nuova giornata parte con questi valori (poi li puoi cambiare giorno per giorno).</p>
            <div className="campi-riga">
              <div className="campo">
                <span>Riserva per domani</span>
                <InputGrammi etichetta="Riserva predefinita" nascondiEtichetta valore={bozza.riserva} onChange={(v) => cambia({ ...bozza, riserva: v ?? 0 })} />
              </div>
              <div className="campo">
                <span>Margine finale</span>
                <InputPercentuale etichetta="Margine finale predefinito" nascondiEtichetta valore={bozza.margine} onChange={(v) => cambia({ ...bozza, margine: v })} />
              </div>
            </div>
          </section>
        </div>

        <div className="colonna">
          <section className="scheda">
            <h2>Aspetto</h2>
            <div className="segmenti" role="radiogroup" aria-label="Tema">
              {([
                ["auto", "Automatico", Monitor],
                ["chiaro", "Chiaro", Sun],
                ["scuro", "Scuro", Moon],
              ] as [Tema, string, typeof Sun][]).map(([v, testo, Icona]) => (
                <button key={v} role="radio" aria-checked={tema === v} className={tema === v ? "attivo" : ""} onClick={() => setTema(v)}>
                  <Icona size={16} /> {testo}
                </button>
              ))}
            </div>
          </section>

          <section className="scheda">
            <h2>Foglio di calcolo</h2>
            <p className="muted piccolo">Preferisci lavorare offline su un foglio? Gli stessi calcoli, con 3 rinfreschi.</p>
            <div className="azioni">
              <a className="btn btn-secondario" href={`${base}download/Pasta_Madre_Rinfreschi.xlsx`} download>
                <Download size={18} /> Excel (.xlsx)
              </a>
              <a className="btn btn-secondario" href={`${base}download/Pasta_Madre_Rinfreschi.ods`} download>
                <Download size={18} /> LibreOffice (.ods)
              </a>
            </div>
          </section>

          <Account />
        </div>
      </div>
    </>
  );
}

function Account() {
  const utente = useAuth().utente!;
  const [fase, setFase] = useState<"riposo" | "conferma" | "riconferma" | "in-corso">("riposo");
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState("");

  const procedi = async (conRiconferma: boolean) => {
    setErrore("");
    setFase("in-corso");
    try {
      if (conRiconferma) await riconferma(utente, usaPassword(utente) ? password : undefined);
      await eliminaAccount(utente);
    } catch (e) {
      if ((e as { code?: string }).code === "auth/requires-recent-login") {
        setFase("riconferma");
        return;
      }
      setErrore(messaggioErrore(e));
      setFase(conRiconferma ? "riconferma" : "conferma");
    }
  };

  return (
    <section className="scheda">
      <div className="titolo-scheda">
        <span className="icona-tondo"><UserRound size={18} /></span>
        <h2>Account</h2>
      </div>
      <p style={{ marginBottom: 4 }}><strong>{utente.displayName || "Il tuo account"}</strong></p>
      <p className="muted piccolo">{utente.email}</p>
      <div className="azioni">
        <button className="btn btn-secondario" onClick={() => esci()}>
          <LogOut size={18} /> Esci
        </button>
        <button className="btn btn-tenue" style={{ color: "var(--warn)" }} onClick={() => setFase("conferma")}>
          <Trash2 size={16} /> Elimina account
        </button>
      </div>
      <p className="piccolo" style={{ marginTop: 12, marginBottom: 0 }}>
        <Link to="/privacy">Come trattiamo i tuoi dati</Link>
      </p>

      {fase !== "riposo" && (
        <div className="conferma">
          <strong>Elimino il tuo account e tutti i tuoi dati (giornate, preferiti, impostazioni)? Non si può tornare indietro.</strong>
          {fase === "riconferma" && (
            <>
              <Avviso tipo="info">Per sicurezza conferma che sei tu.</Avviso>
              {usaPassword(utente) && (
                <label className="campo">
                  <span>Password</span>
                  <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                </label>
              )}
            </>
          )}
          {errore && <div className="messaggio-errore">{errore}</div>}
          <div className="azioni">
            <button className="btn btn-pericolo" disabled={fase === "in-corso"} onClick={() => procedi(fase === "riconferma")}>
              {fase === "in-corso" ? "Elimino…" : fase === "riconferma" ? (usaPassword(utente) ? "Conferma ed elimina" : "Conferma con Google ed elimina") : "Sì, elimina tutto"}
            </button>
            <button className="btn btn-secondario" disabled={fase === "in-corso"} onClick={() => { setFase("riposo"); setErrore(""); }}>
              Annulla
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
