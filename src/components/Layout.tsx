import { ArrowLeftRight, CalendarDays, Settings, Wheat } from "lucide-react";
import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { StatoSalvataggio } from "./ui";

const VOCI = [
  { a: "/", testo: "Oggi", Icona: Wheat, fine: true },
  { a: "/contrario", testo: "Al contrario", Icona: ArrowLeftRight },
  { a: "/storico", testo: "Storico", Icona: CalendarDays },
  { a: "/impostazioni", testo: "Impostazioni", Icona: Settings },
];

export function Marchio() {
  return (
    <Link to="/" className="marchio">
      <img src={`${import.meta.env.BASE_URL}icona.svg`} alt="" width={34} height={34} />
      <span>Pasta Madre</span>
    </Link>
  );
}

export function Layout({ children, navigazione = true }: { children: ReactNode; navigazione?: boolean }) {
  return (
    <div className={`app ${navigazione ? "con-nav" : ""}`}>
      <header className="testata">
        <div className="testata-dentro">
          <Marchio />
          {navigazione && (
            <>
              <nav className="nav-alto" aria-label="Sezioni">
                {VOCI.map(({ a, testo, Icona, fine }) => (
                  <NavLink key={a} to={a} end={fine}>
                    <Icona size={18} /> {testo}
                  </NavLink>
                ))}
              </nav>
              <StatoSalvataggio />
            </>
          )}
        </div>
      </header>
      <main className="contenuto">{children}</main>
      <footer className="piede">
        Pasta Madre · <Link to="/privacy">Privacy</Link> · <Link to="/guida">Come funziona</Link>
      </footer>
      {navigazione && (
        <nav className="nav-basso" aria-label="Sezioni">
          {VOCI.map(({ a, testo, Icona, fine }) => (
            <NavLink key={a} to={a} end={fine}>
              <Icona size={22} />
              {testo}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
