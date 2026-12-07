import { CalendarDays, ChefHat, Link2, Smartphone } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate } from "react-router";
import { accediConEmail, accediConGoogle, messaggioErrore, recuperaPassword, registrati, useAuth } from "../lib/auth";
import { configurato } from "../lib/firebase";

type Modo = "accedi" | "registrati" | "recupera";

export default function Accedi() {
  const { utente, avviso } = useAuth();
  const [modo, setModo] = useState<Modo>("accedi");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState("");
  const [ok, setOk] = useState("");
  const [attesa, setAttesa] = useState(false);

  if (utente) return <Navigate to="/" replace />;

  const esegui = async (f: () => Promise<void>) => {
    setErrore("");
    setOk("");
    setAttesa(true);
    try {
      await f();
    } catch (e) {
      setErrore(messaggioErrore(e));
    } finally {
      setAttesa(false);
    }
  };

  const invia = (e: FormEvent) => {
    e.preventDefault();
    if (modo === "accedi") esegui(() => accediConEmail(email, password));
    else if (modo === "registrati") esegui(() => registrati(nome, email, password));
    else
      esegui(async () => {
        await recuperaPassword(email);
        setOk("Ti abbiamo mandato un'email con il link per scegliere una nuova password. Controlla anche lo spam.");
      });
  };

  const cambiaModo = (m: Modo) => {
    setModo(m);
    setErrore("");
    setOk("");
  };

  return (
    <div className="accesso">
      <div className="vetrina">
        <div className="sopratitolo">Calcolatore dei rinfreschi</div>
        <h1>
          Sempre la pasta madre <span className="evidenza">giusta</span>, al grammo.
        </h1>
        <p className="lead">
          Scrivi i tuoi impasti di domani: ti diciamo quanta pasta madre mettere nel primo rinfresco per avere abbastanza per
          impastare <em>e</em> per la riserva del giorno dopo.
        </p>
        <ul className="punti">
          <li>
            <span className="icona-tondo"><ChefHat size={18} /></span>
            <div><strong>Cosa pesare, rinfresco per rinfresco</strong><span className="muted">Pasta madre, farina e acqua, con la modalità cucina passo passo.</span></div>
          </li>
          <li>
            <span className="icona-tondo"><Link2 size={18} /></span>
            <div><strong>La riserva di ieri, già pronta</strong><span className="muted">Ogni giorno riparte dalla riserva che hai tenuto.</span></div>
          </li>
          <li>
            <span className="icona-tondo"><CalendarDays size={18} /></span>
            <div><strong>Storico e preferiti</strong><span className="muted">Rifai uguale una giornata passata, aggiungi i tuoi impasti con un tocco.</span></div>
          </li>
          <li>
            <span className="icona-tondo"><Smartphone size={18} /></span>
            <div><strong>Telefono e computer</strong><span className="muted">Si installa come un'app e funziona anche senza rete.</span></div>
          </li>
        </ul>
      </div>

      <section className="scheda">
        <h2>{modo === "accedi" ? "Bentornato" : modo === "registrati" ? "Crea il tuo account" : "Password dimenticata"}</h2>
        {avviso && <div className="messaggio-errore" role="alert" style={{ marginBottom: 12 }}>{avviso}</div>}
        {!configurato && (
          <p className="messaggio-errore">Il sito non è ancora collegato al database (manca la configurazione Firebase).</p>
        )}
        <div className="form-accesso">
          {modo !== "recupera" && (
            <>
              <button className="btn btn-google btn-largo" disabled={attesa} onClick={() => esegui(accediConGoogle)}>
                <LogoGoogle /> Continua con Google
              </button>
              <div className="separatore">oppure con email</div>
            </>
          )}
          <form className="form-accesso" onSubmit={invia}>
            {modo === "registrati" && (
              <label className="campo">
                <span>Come ti chiami? <span className="muted">(facoltativo)</span></span>
                <input className="input" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} />
              </label>
            )}
            <label className="campo">
              <span>Email</span>
              <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {modo !== "recupera" && (
              <label className="campo">
                <span>Password</span>
                <input
                  className="input"
                  type="password"
                  autoComplete={modo === "accedi" ? "current-password" : "new-password"}
                  required
                  minLength={modo === "registrati" ? 6 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {modo === "registrati" && <small>Almeno 6 caratteri.</small>}
              </label>
            )}
            {errore && <div className="messaggio-errore" role="alert">{errore}</div>}
            {ok && <div className="messaggio-ok" role="status">{ok}</div>}
            <button className="btn btn-primario btn-largo" type="submit" disabled={attesa}>
              {attesa ? "Un attimo…" : modo === "accedi" ? "Accedi" : modo === "registrati" ? "Crea account" : "Mandami il link"}
            </button>
          </form>
          <div className="piccolo" style={{ display: "grid", gap: 6, textAlign: "center" }}>
            {modo === "accedi" && (
              <>
                <span>Non hai un account? <button className="btn-link" onClick={() => cambiaModo("registrati")}>Registrati</button></span>
                <button className="btn-link" onClick={() => cambiaModo("recupera")}>Ho dimenticato la password</button>
              </>
            )}
            {modo !== "accedi" && (
              <span>Hai già un account? <button className="btn-link" onClick={() => cambiaModo("accedi")}>Accedi</button></span>
            )}
          </div>
          {modo === "registrati" && (
            <p className="muted piccolo" style={{ margin: 0 }}>
              Creando l'account accetti come trattiamo i dati, descritto nella <a href="#/privacy">pagina privacy</a>.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function LogoGoogle() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
