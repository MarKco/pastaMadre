import { ArrowLeft, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Caricamento, InputGrammi } from "../components/ui";
import { useAuth } from "../lib/auth";
import { eliminaPreferito, nuovoId, salvaPreferito, type Preferito } from "../lib/dati";
import { traccia, usePreferiti } from "../lib/hooks";

export default function Preferiti() {
  const uid = useAuth().utente!.uid;
  const preferiti = usePreferiti(uid);
  const [nome, setNome] = useState("");
  const [grammi, setGrammi] = useState<number | null>(null);
  if (!preferiti) return <Caricamento />;

  const aggiungi = () => {
    if (!nome.trim() || !grammi) return;
    traccia(salvaPreferito(uid, { id: nuovoId(), nome: nome.trim(), grammi })).catch(() => {});
    setNome("");
    setGrammi(null);
  };
  const modifica = (p: Preferito, campi: Partial<Preferito>) => traccia(salvaPreferito(uid, { ...p, ...campi })).catch(() => {});

  return (
    <>
      <div className="intestazione-pagina">
        <div>
          <Link to="/" className="btn btn-tenue" style={{ marginLeft: -10 }}><ArrowLeft size={18} /> Oggi</Link>
          <h1 style={{ margin: "6px 0 4px" }}>Impasti preferiti</h1>
          <p className="muted">Gli impasti che fai spesso: in "Oggi" li aggiungi con un tocco.</p>
        </div>
      </div>
      <div className="griglia">
        <section className="scheda">
          <div className="titolo-scheda">
            <span className="icona-tondo"><Star size={18} /></span>
            <h2>I tuoi preferiti</h2>
          </div>
          {preferiti.length === 0 ? (
            <div className="vuoto">Nessun preferito. Aggiungine uno qui, oppure tocca la stella accanto a un impasto in "Oggi".</div>
          ) : (
            <div className="lista-impasti">
              {preferiti.map((p) => (
                <div className="riga-impasto" key={p.id}>
                  <input
                    className="input"
                    aria-label="Nome"
                    defaultValue={p.nome}
                    maxLength={60}
                    onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== p.nome && modifica(p, { nome: e.target.value.trim() })}
                  />
                  <InputGrammi
                    etichetta={`Pasta madre per ${p.nome}`}
                    nascondiEtichetta
                    valore={p.grammi}
                    onChange={(v) => v && modifica(p, { grammi: v })}
                  />
                  <button className="btn-icona" aria-label={`Elimina ${p.nome}`} onClick={() => traccia(eliminaPreferito(uid, p.id)).catch(() => {})}>
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="scheda">
          <h2>Nuovo preferito</h2>
          <form
            className="form-accesso"
            onSubmit={(e) => {
              e.preventDefault();
              aggiungi();
            }}
          >
            <label className="campo">
              <span>Nome</span>
              <input className="input" placeholder="Es. Colomba" value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} />
            </label>
            <div className="campo">
              <span>Pasta madre</span>
              <InputGrammi etichetta="Pasta madre" nascondiEtichetta valore={grammi} onChange={setGrammi} />
            </div>
            <button className="btn btn-primario" type="submit" disabled={!nome.trim() || !grammi}>
              <Plus size={18} /> Aggiungi
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
