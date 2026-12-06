import { ArrowLeftRight, Scale } from "lucide-react";
import { useMemo } from "react";
import { Avviso, ElencoRinfreschi, InputGrammi, InputPercentuale, g, numero } from "../components/ui";
import { useAuth } from "../lib/auth";
import { calcolaInverso } from "../lib/calcolo";
import { useImpostazioni, useLocale } from "../lib/hooks";

export default function Contrario() {
  const uid = useAuth().utente!.uid;
  const { impostazioni } = useImpostazioni(uid);
  const [v, setV] = useLocale<{ partenza: number | null; riserva: number | null; margine: number | null }>(
    `pastamadre.contrario.${uid}`,
    { partenza: null, riserva: null, margine: null },
  );
  const riserva = v.riserva ?? impostazioni.riserva;
  const margine = v.margine ?? impostazioni.margine;
  const r = useMemo(
    () => calcolaInverso({ partenza: v.partenza ?? 0, riserva, margine, parametri: impostazioni.rinfreschi }),
    [v.partenza, riserva, margine, impostazioni.rinfreschi],
  );
  const n = r.rinfreschi.length;

  return (
    <>
      <div className="intestazione-pagina">
        <div>
          <div className="sopratitolo">Al contrario</div>
          <h1 style={{ marginBottom: 4 }}>Ho questa pasta madre: quanta ne avrò?</h1>
          <p className="muted">Scrivi quanta ne rinfreschi e scopri quanto potrai impastare.</p>
        </div>
      </div>
      <div className="griglia">
        <div className="colonna">
          <section className="scheda">
            <div className="titolo-scheda">
              <span className="icona-tondo"><ArrowLeftRight size={18} /></span>
              <h2>Cosa hai</h2>
            </div>
            <div className="campo" style={{ marginBottom: 14 }}>
              <span>Pasta madre al 1° rinfresco</span>
              <InputGrammi etichetta="Pasta madre al 1° rinfresco" nascondiEtichetta valore={v.partenza} onChange={(x) => setV({ ...v, partenza: x })} />
            </div>
            <div className="campi-riga">
              <div className="campo">
                <span>Riserva per domani</span>
                <InputGrammi etichetta="Riserva per domani" nascondiEtichetta valore={riserva} onChange={(x) => setV({ ...v, riserva: x ?? 0 })} />
              </div>
              <div className="campo">
                <span>Margine di sicurezza</span>
                <InputPercentuale etichetta="Margine di sicurezza" nascondiEtichetta valore={margine} onChange={(x) => setV({ ...v, margine: x })} />
              </div>
            </div>
          </section>
          <section className="scheda">
            <div className="titolo-scheda">
              <span className="icona-tondo"><Scale size={18} /></span>
              <h2>Cosa pesare</h2>
            </div>
            <ElencoRinfreschi righe={r.rinfreschi} />
          </section>
        </div>
        <div className="colonna">
          <section className="risultato" aria-live="polite">
            <div className="etichetta-risultato">Disponibile per gli impasti</div>
            <div className="numero-grande">
              {numero(r.disponibile)}
              <small>g</small>
            </div>
            <p>
              Dopo {n === 1 ? "il rinfresco" : `il ${n}° rinfresco`} avrai {g(r.ottenuto)} di pasta madre.
            </p>
          </section>
          {(v.partenza ?? 0) > 0 && !r.bastaPerRiserva && (
            <Avviso tipo="attenzione">Non basta nemmeno per la riserva di domani.</Avviso>
          )}
          <section className="scheda">
            <h2>Come si divide</h2>
            <div className="divisione">
              <div className="divisione-riga"><span>Per gli impasti</span><span className="num">{g(r.disponibile)}</span></div>
              <div className="divisione-riga"><span>Riserva per domani</span><span className="num">{g(riserva)}</span></div>
              <div className="divisione-riga"><span>Avanzo di sicurezza</span><span className="num">{g(Math.max(0, r.avanzo))}</span></div>
              <div className="divisione-riga"><span>Totale ottenuto</span><span className="num">{g(r.ottenuto)}</span></div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
