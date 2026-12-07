// Crea nell'emulatore Firestore i documenti di configurazione che nel progetto vero si creano dalla console.
// Uso: npm run emulatori (in un altro terminale), poi npm run emulatori:dati
const PROGETTO = "demo-pastamadre";
const base = `http://127.0.0.1:8080/v1/projects/${PROGETTO}/databases/(default)/documents`;
const scrivi = (percorso, campi) =>
  fetch(`${base}/${percorso}`, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields: campi }),
  }).then((r) => {
    if (!r.ok) throw new Error(`${percorso}: ${r.status}`);
  });

await scrivi("config/limiti", { maxUtenti: { integerValue: "10" }, maxScrittureGiorno: { integerValue: "300" } });
await scrivi("contatori/utenti", { n: { integerValue: "0" } });
console.log("Configurazione creata: 10 utenti, 300 scritture al giorno.");
