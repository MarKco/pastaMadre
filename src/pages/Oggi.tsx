import { ChefHat, Link2, Plus, Scale, Sparkles, Star, Trash2, Wheat } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Link } from "react-router";
import { Avviso, Caricamento, Divisione, ElencoRinfreschi, InputGrammi, InputPercentuale, g, numero } from "../components/ui";
import { useAuth } from "../lib/auth";
import { calcolaDiretto } from "../lib/calcolo";
import { dataLeggibile, eliminaPreferito, limiteRaggiunto, maxScrittureGiorno, nuovoId, oggi, salvaPreferito } from "../lib/dati";
import { traccia, useGiornata, useImpostazioni, usePreferiti, useStatoSalvataggio } from "../lib/hooks";

export default function Oggi() {
  const uid = useAuth().utente!.uid;
  const data = oggi();
  const { impostazioni, pronte } = useImpostazioni(uid);
  const { giornata, aggiorna } = useGiornata(uid, data, impostazioni, pronte, true);
  const preferiti = usePreferiti(uid);
  const statoSalvataggio = useStatoSalvataggio();

  // oggi i rinfreschi seguono sempre le impostazioni attuali
  const parametri = impostazioni.rinfreschi;
  useEffect(() => {
    if (giornata && JSON.stringify(giornata.parametri) !== JSON.stringify(parametri)) aggiorna({ parametri });
  }, [giornata, parametri, aggiorna]);

  const r = useMemo(
    () => (giornata ? calcolaDiretto({ ...giornata, parametri }) : null),
    [giornata, parametri],
  );

  if (!giornata || !r) return <Caricamento />;

  const impasti = giornata.impasti;
  const setImpasti = (nuovi: typeof impasti) => aggiorna({ impasti: nuovi });
  const ultimo = r.rinfreschi.length;
  const ePreferito = (nome: string, grammi: number) =>
    preferiti?.find((p) => p.nome.trim().toLowerCase() === nome.trim().toLowerCase() && p.grammi === grammi);

  return (
    <>
      <div className="intestazione-pagina">
        <div>
          <div className="sopratitolo">Oggi</div>
          <h1 style={{ marginBottom: 0 }}>{dataLeggibile(data, false)}</h1>
        </div>
        <Link to="/cucina" className="btn btn-primario">
          <ChefHat size={18} /> Modalità cucina
        </Link>
      </div>

      {statoSalvataggio === "errore" && limiteRaggiunto() && (
        <div style={{ marginBottom: 20 }}>
          <Avviso tipo="attenzione">
            Oggi hai già fatto {maxScrittureGiorno()} salvataggi, il massimo giornaliero: puoi continuare a fare i calcoli,
            ma le modifiche non vengono salvate fino a domani.
          </Avviso>
        </div>
      )}

      <div className="griglia">
        <div className="colonna">
          {/* ------------------------------------------------ impasti */}
          <section className="scheda">
            <div className="titolo-scheda">
              <span className="icona-tondo"><Wheat size={18} /></span>
              <h2>Impasti di oggi</h2>
            </div>
            <p className="muted piccolo">Per ogni impasto, quanta pasta madre serve.</p>

            {preferiti && preferiti.length > 0 && (
              <div className="chips" aria-label="Aggiungi dai preferiti">
                {preferiti.map((p) => (
                  <button
                    key={p.id}
                    className="chip"
                    onClick={() => setImpasti([...impasti, { id: nuovoId(), nome: p.nome, grammi: p.grammi }])}
                  >
                    <Plus size={14} /> {p.nome} <span className="g">{g(p.grammi)}</span>
                  </button>
                ))}
              </div>
            )}

            {impasti.length === 0 ? (
              <div className="vuoto">Nessun impasto. Aggiungine uno{preferiti?.length ? " o tocca un preferito qui sopra" : ""}.</div>
            ) : (
              <div className="lista-impasti">
                {impasti.map((imp, i) => {
                  const pref = ePreferito(imp.nome, imp.grammi);
                  return (
                    <div key={imp.id} className="riga-impasto">
                      <input
                        className="input"
                        aria-label={`Nome impasto ${i + 1}`}
                        placeholder="Es. Panettone"
                        value={imp.nome}
                        maxLength={60}
                        onChange={(e) =>
                          setImpasti(impasti.map((x) => (x.id === imp.id ? { ...x, nome: e.target.value } : x)))
                        }
                      />
                      <InputGrammi
                        etichetta={`Pasta madre per ${imp.nome || `impasto ${i + 1}`}`}
                        nascondiEtichetta
                        valore={imp.grammi || null}
                        onChange={(v) => setImpasti(impasti.map((x) => (x.id === imp.id ? { ...x, grammi: v ?? 0 } : x)))}
                      />
                      <div style={{ display: "flex" }}>
                        <button
                          className="btn-icona"
                          title={pref ? "Togli dai preferiti" : "Salva tra i preferiti"}
                          aria-label={pref ? "Togli dai preferiti" : "Salva tra i preferiti"}
                          disabled={!imp.nome.trim() || !imp.grammi}
                          style={{ color: pref ? "var(--accent)" : undefined, display: imp.nome.trim() && imp.grammi ? undefined : "none" }}
                          onClick={() =>
                            traccia(
                              pref
                                ? eliminaPreferito(uid, pref.id)
                                : salvaPreferito(uid, { id: nuovoId(), nome: imp.nome.trim(), grammi: imp.grammi }),
                            )
                          }
                        >
                          <Star size={18} fill={pref ? "currentColor" : "none"} />
                        </button>
                        <button
                          className="btn-icona"
                          aria-label={`Elimina ${imp.nome || "impasto"}`}
                          title="Elimina"
                          onClick={() => setImpasti(impasti.filter((x) => x.id !== imp.id))}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="azioni">
              <button className="btn btn-secondario" onClick={() => setImpasti([...impasti, { id: nuovoId(), nome: "", grammi: 0 }])}>
                <Plus size={18} /> Aggiungi impasto
              </button>
              <Link className="btn btn-tenue" to="/preferiti">
                <Star size={16} /> Preferiti
              </Link>
            </div>

            <div className="totale-riga">
              <span>Totale per gli impasti</span>
              <span className="num">{g(r.totaleImpasti)}</span>
            </div>
          </section>

          {/* ------------------------------------------------ riserva */}
          <section className="scheda">
            <div className="titolo-scheda">
              <span className="icona-tondo"><Scale size={18} /></span>
              <h2>Riserva e sicurezza</h2>
            </div>
            <div className="campi-riga">
              <div className="campo">
                <span>Riserva per domani</span>
                <InputGrammi etichetta="Riserva per domani" nascondiEtichetta valore={giornata.riserva} onChange={(v) => aggiorna({ riserva: v ?? 0 })} />
              </div>
              <div className="campo">
                <span>Margine finale</span>
                <InputPercentuale etichetta="Margine finale" nascondiEtichetta valore={giornata.margine} onChange={(v) => aggiorna({ margine: v })} />
              </div>
            </div>
            <p className="muted piccolo" style={{ marginTop: 8 }}>
              Il margine finale copre la pasta che resta nella ciotola dopo l'ultimo rinfresco. Lo scarto di ogni
              rinfresco si imposta in <Link to="/impostazioni">Impostazioni</Link>.
            </p>
            <div className="campo" style={{ marginTop: 14 }}>
              <span>Pasta madre che ho adesso <span className="muted">(facoltativo)</span></span>
              <InputGrammi
                etichetta="Pasta madre che ho adesso"
                nascondiEtichetta
                placeholder="—"
                valore={giornata.hoAdesso}
                onChange={(v) => aggiorna({ hoAdesso: v, hoAdessoDaGiornata: null })}
              />
              {giornata.hoAdessoDaGiornata && giornata.hoAdesso !== null && (
                <span className="nota-campo">
                  <Link2 size={14} /> È la riserva tenuta {descriviGiorno(giornata.hoAdessoDaGiornata, data)}
                </span>
              )}
            </div>
          </section>
        </div>

        <div className="colonna">
          {/* ------------------------------------------------ risultato */}
          <section className="risultato" aria-live="polite">
            <div className="etichetta-risultato">Da rinfrescare al 1° rinfresco</div>
            <div className="numero-grande">
              {numero(r.partenza)}
              <small>g</small>
            </div>
            <p>
              Dopo {ultimo === 1 ? "il rinfresco" : `il ${ultimo}° rinfresco`} avrai {g(r.ottenuto)}: servono {g(r.obiettivo)} (impasti + riserva + margine).
            </p>
          </section>

          {r.controllo &&
            (r.controllo.basta ? (
              <Avviso tipo="ok">
                Basta! Hai {g(giornata.hoAdesso ?? 0)}: avanzano {g(r.controllo.differenza)} che non servono.
              </Avviso>
            ) : (
              <Avviso tipo="attenzione">
                Non basta: mancano {g(r.controllo.differenza)}. Riduci gli impasti o la riserva per domani.
              </Avviso>
            ))}

          <section className="scheda">
            <div className="titolo-scheda">
              <span className="icona-tondo"><Scale size={18} /></span>
              <h2>Cosa pesare</h2>
            </div>
            <ElencoRinfreschi righe={r.rinfreschi} fatti={giornata.fatti} />
            <p className="muted piccolo" style={{ marginTop: 12, marginBottom: 0 }}>
              A ogni rinfresco usa <strong>tutta</strong> la pasta madre ottenuta da quello prima.
            </p>
          </section>

          <section className="scheda">
            <div className="titolo-scheda">
              <span className="icona-tondo"><Sparkles size={18} /></span>
              <h2>Dopo l'ultimo rinfresco</h2>
            </div>
            <Divisione impasti={r.totaleImpasti} riserva={giornata.riserva} avanzo={r.avanzo} totale={r.ottenuto} />
            <p className="muted piccolo" style={{ marginTop: 12, marginBottom: 0 }}>
              Con la riserva di {g(giornata.riserva)}, domani potrai impastare al massimo circa{" "}
              <strong>{g(r.capacitaDomani)}</strong> di pasta madre. Se ti serve di più, aumenta la riserva già oggi.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}

function descriviGiorno(da: string, oggi: string): string {
  const giorni = Math.round((Date.parse(oggi) - Date.parse(da)) / 86400000);
  if (giorni === 1) return "ieri";
  if (giorni === 2) return "l'altro ieri";
  return dataLeggibile(da, false).toLowerCase();
}
