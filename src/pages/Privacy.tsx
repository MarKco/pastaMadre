import { Link } from "react-router-dom";
import { emailContatto } from "../lib/firebase";

export default function Privacy() {
  return (
    <article className="testo-lungo">
      <div className="sopratitolo">Privacy</div>
      <h1>Come trattiamo i tuoi dati</h1>
      <p className="muted">Ultimo aggiornamento: 7 dicembre 2026</p>

      <p>
        Pasta Madre è un calcolatore gratuito per i rinfreschi della pasta madre. Raccogliamo solo i dati che servono a farlo
        funzionare e non li usiamo per nient'altro: niente pubblicità, niente profilazione, niente vendita a terzi.
      </p>

      <h2>Cosa salviamo</h2>
      <ul>
        <li><strong>Account</strong>: la tua email, il nome se lo indichi e, se accedi con Google, il nome e l'immagine del profilo che Google ci comunica. La password non la vediamo mai: la gestisce Google Firebase in forma cifrata.</li>
        <li><strong>I tuoi calcoli</strong>: le giornate (impasti, grammi, riserva, margine, rinfreschi fatti), gli impasti preferiti e le impostazioni dei rinfreschi.</li>
        <li><strong>Sul tuo dispositivo</strong>: una copia dei dati per usare il sito senza rete, la preferenza del tema e i valori del calcolo "al contrario".</li>
      </ul>
      <p>Non usiamo cookie di profilazione né strumenti di statistica.</p>

      <h2>Dove stanno</h2>
      <p>
        I tuoi calcoli sono conservati su <strong>Google Firebase Firestore</strong>, su server nell'Unione Europea. Gli account
        sono gestiti da <strong>Firebase Authentication</strong>, che Google può trattare anche fuori dall'Unione Europea con le
        garanzie previste dal GDPR (EU-US Data Privacy Framework e clausole contrattuali standard). Google agisce come
        responsabile del trattamento. Il sito è pubblicato tramite <strong>GitHub Pages</strong>,
        che può registrare l'indirizzo IP di chi visita per motivi di sicurezza. Per proteggere il sito dagli abusi può essere
        usato Google reCAPTCHA.
      </p>
      <p>Ogni utente può leggere e modificare <strong>solo i propri dati</strong>: lo impongono le regole di sicurezza del database.</p>

      <h2>Per quanto tempo</h2>
      <p>Finché tieni l'account. Puoi cancellare le singole giornate dallo storico in qualsiasi momento.</p>

      <h2>I tuoi diritti</h2>
      <p>
        Puoi vedere, correggere e cancellare i tuoi dati direttamente dal sito. Da <Link to="/impostazioni">Impostazioni</Link> →{" "}
        <em>Elimina account</em> cancelli in un colpo l'account e tutti i dati collegati. Puoi anche chiedere una copia dei tuoi
        dati, o fare qualsiasi altra richiesta prevista dal GDPR, scrivendo all'indirizzo qui sotto. Hai inoltre il diritto di
        rivolgerti al Garante per la protezione dei dati personali.
      </p>

      <h2>Contatti</h2>
      {emailContatto ? (
        <p>
          Per qualsiasi domanda: <strong>{emailContatto}</strong>{" "}
          (<a href={`mailto:${emailContatto}`}>scrivi</a>)
        </p>
      ) : (
        <p className="muted">Indirizzo di contatto non configurato.</p>
      )}
    </article>
  );
}
