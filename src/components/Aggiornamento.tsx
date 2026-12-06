import { RefreshCw, X } from "lucide-react";
import { useRegisterSW } from "virtual:pwa-register/react";

/** Avviso quando è pronta una nuova versione del sito: si aggiorna solo se l'utente lo chiede. */
export function Aggiornamento() {
  const {
    needRefresh: [daAggiornare, setDaAggiornare],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // controlla gli aggiornamenti ogni ora, per chi tiene il sito aperto a lungo
      if (reg) setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    },
  });
  if (!daAggiornare) return null;
  return (
    <div className="avviso-aggiornamento" role="status">
      <span>È disponibile una nuova versione.</span>
      <button className="btn btn-primario" onClick={() => updateServiceWorker(true)}>
        <RefreshCw size={16} /> Aggiorna
      </button>
      <button className="btn-icona" aria-label="Più tardi" onClick={() => setDaAggiornare(false)}>
        <X size={18} />
      </button>
    </div>
  );
}
