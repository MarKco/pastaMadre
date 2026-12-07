import { Link } from "react-router";

export default function Guida() {
  return (
    <article className="testo-lungo">
      <div className="sopratitolo">Come funziona</div>
      <h1>Il calcolo, in parole semplici</h1>

      <p>
        Ogni giorno rinfreschi la pasta madre una o più volte. A ogni rinfresco aggiungi farina e acqua, in proporzione alla
        pasta madre che hai, e usi <strong>tutta</strong> la pasta ottenuta nel rinfresco successivo. Con il risultato
        dell'ultimo rinfresco impasti e tieni da parte una <strong>riserva</strong>, da cui ripartirai il giorno dopo.
      </p>

      <h2>Le proporzioni</h2>
      <p>
        Di base i rinfreschi sono tre. Per ogni 100 g di pasta madre si aggiungono 90 g di farina e acqua pari al 35% della
        farina nel primo rinfresco, al 40% nel secondo e nel terzo. Così 100 g di pasta madre diventano 221,5 g al primo
        rinfresco e 226 g al secondo e al terzo: in tutto crescono di circa 11,3 volte.
      </p>
      <p>Numero di rinfreschi, farina e acqua si cambiano in <Link to="/impostazioni">Impostazioni</Link>.</p>

      <h2>Lo scarto di ogni rinfresco</h2>
      <p>
        Prima di ogni rinfresco una parte della pasta madre si perde: quella che resta nell'acqua, o la parte secca in alto
        che si toglie. In <Link to="/impostazioni">Impostazioni</Link> puoi indicare lo <strong>scarto</strong> di ogni
        rinfresco in percentuale. Il sito ti dice quanta pasta madre prendere, quanta toglierne e quanta rinfrescarne, e
        aumenta di conseguenza la pasta madre di partenza. Il <strong>margine finale</strong> copre invece solo quello che
        resta nella ciotola dopo l'ultimo rinfresco: se usi lo scarto, puoi abbassarlo.
      </p>

      <h2>Il calcolo</h2>
      <ol>
        <li>Si sommano i grammi di pasta madre di tutti gli impasti.</li>
        <li>Si aggiunge la riserva per domani, poi il margine finale (di base il 3%, per la pasta che resta nella ciotola).</li>
        <li>Si divide per quanto cresce la pasta madre in tutti i rinfreschi: è la pasta madre da cui partire.</li>
      </ol>
      <p>
        Farina, acqua e partenza si arrotondano sempre al grammo <strong>per eccesso</strong>: la pasta madre ottenuta non sarà
        mai meno di quella che serve. Quello che avanza è l'"avanzo di sicurezza".
      </p>

      <h2>Un esempio</h2>
      <p>
        Ti servono 1.450 g di pasta madre per gli impasti e vuoi tenere 300 g di riserva. Con il margine del 3% servono 1.803 g.
        Divisi per 11,3 fanno 160 g: è la pasta madre da cui partire.
      </p>
      <ul>
        <li>1° rinfresco: 160 g di pasta madre + 144 g di farina + 51 g di acqua = 355 g</li>
        <li>2° rinfresco: 355 g + 320 g + 128 g = 803 g</li>
        <li>3° rinfresco: 803 g + 723 g + 290 g = 1.816 g</li>
      </ul>
      <p>Alla fine: 1.450 g per gli impasti, 300 g di riserva e 66 g di avanzo.</p>

      <h2>La riserva concatenata</h2>
      <p>
        Quando apri la giornata di oggi, il campo "Pasta madre che ho adesso" si compila da solo con la riserva dell'ultima
        giornata salvata, e il sito ti dice subito se basta.
      </p>

      <h2>Senza rete e sul telefono</h2>
      <p>
        Il sito salva una copia dei dati sul dispositivo: funziona anche senza rete e sincronizza appena torna. Dal browser del
        telefono puoi aggiungerlo alla schermata Home (su iPhone: Condividi → Aggiungi alla schermata Home; su Android: menu →
        Installa app) e usarlo come un'app.
      </p>
    </article>
  );
}
