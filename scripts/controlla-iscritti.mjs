// Eseguito ogni ora da .github/workflows/iscritti.yml.
//
// 1. Legge da Firestore quanti sono gli iscritti (contatori/utenti.n) e il limite (config/limiti.maxUtenti).
// 2. Nuovi iscritti (o account eliminati): commento sulla issue "Iscritti a Pasta Madre".
// 3. Soglie (10, 25, 50, …): una issue per ogni soglia raggiunta, una volta sola.
// 4. Iscritti >= limite: chiude le registrazioni su Firebase Auth; sotto il limite le riapre.
//
// Il repository è pubblico: nelle issue vanno SOLO numeri, mai email o nomi.
// GitHub avvisa il proprietario per email/app perché le issue gli vengono assegnate.
//
// Variabili d'ambiente: GOOGLE_TOKEN (dal passo di autenticazione), PROGETTO, GITHUB_TOKEN, GITHUB_REPOSITORY, PROPRIETARIO.

const { GOOGLE_TOKEN, PROGETTO, GITHUB_TOKEN, GITHUB_REPOSITORY, PROPRIETARIO } = process.env;
for (const [k, v] of Object.entries({ GOOGLE_TOKEN, PROGETTO, GITHUB_TOKEN, GITHUB_REPOSITORY, PROPRIETARIO })) {
  if (!v) throw new Error(`manca la variabile ${k}`);
}

const SOGLIE = [10, 25, 50, 100, 250, 500, 1000];
const TITOLO_ISCRITTI = "Iscritti a Pasta Madre";
const ETICHETTA_ISCRITTI = "iscritti";
const ETICHETTA_SOGLIA = "soglia-iscritti";
const SEGNO = /<!-- iscritti:(\d+) registrazioni:(aperte|chiuse) -->/;

// ------------------------------------------------------------------ Google

async function google(url, opzioni = {}) {
  const r = await fetch(url, {
    ...opzioni,
    headers: { Authorization: `Bearer ${GOOGLE_TOKEN}`, "Content-Type": "application/json", ...(opzioni.headers ?? {}) },
  });
  if (!r.ok) throw new Error(`${opzioni.method ?? "GET"} ${url.split("?")[0]}: ${r.status} ${await r.text()}`);
  return r.json();
}
const FIRESTORE = `https://firestore.googleapis.com/v1/projects/${PROGETTO}/databases/(default)/documents`;
const intero = (campo) => Number(campo?.integerValue ?? campo?.doubleValue ?? 0);

const contatore = await google(`${FIRESTORE}/contatori/utenti`);
const limiti = await google(`${FIRESTORE}/config/limiti`);
const iscritti = intero(contatore.fields?.n);
const maxUtenti = intero(limiti.fields?.maxUtenti);

const CONFIG_AUTH = `https://identitytoolkit.googleapis.com/admin/v2/projects/${PROGETTO}/config`;
const auth = await google(CONFIG_AUTH);
const chiuseOra = Boolean(auth.client?.permissions?.disabledUserSignup);
const daChiudere = iscritti >= maxUtenti;

console.log(`iscritti ${iscritti} / limite ${maxUtenti}; registrazioni ${chiuseOra ? "chiuse" : "aperte"}`);

// ------------------------------------------------------------------ GitHub

async function github(percorso, opzioni = {}) {
  const r = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}${percorso}`, {
    ...opzioni,
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(opzioni.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!r.ok) throw new Error(`GitHub ${opzioni.method ?? "GET"} ${percorso}: ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}
const post = (percorso, corpo) => github(percorso, { method: "POST", body: JSON.stringify(corpo) });

async function etichetta(nome, colore, descrizione) {
  try {
    await github(`/labels/${encodeURIComponent(nome)}`);
  } catch {
    await post("/labels", { name: nome, color: colore, description: descrizione });
  }
}
await etichetta(ETICHETTA_ISCRITTI, "6f9a7e", "Notifiche automatiche sugli iscritti");
await etichetta(ETICHETTA_SOGLIA, "e09a7b", "Soglia di iscritti raggiunta");

const tutte = async (etichettaIssue) =>
  github(`/issues?labels=${etichettaIssue}&state=all&per_page=100`).then((l) => l.filter((i) => !i.pull_request));

// issue unica degli iscritti: lo stato dell'ultima esecuzione sta in un commento HTML nascosto
let issue = (await tutte(ETICHETTA_ISCRITTI)).find((i) => i.title === TITOLO_ISCRITTI);
const segno = (n, chiuse) => `<!-- iscritti:${n} registrazioni:${chiuse ? "chiuse" : "aperte"} -->`;
let prima = null;

if (!issue) {
  issue = await post("/issues", {
    title: TITOLO_ISCRITTI,
    labels: [ETICHETTA_ISCRITTI],
    assignees: [PROPRIETARIO],
    body:
      `Qui arriva un commento ogni volta che cambia il numero di iscritti al sito (controllo ogni ora).\n\n` +
      `Iscritti adesso: **${iscritti}** su un massimo di **${maxUtenti}**.\n\n` +
      `Il limite si cambia da Firestore, documento \`config/limiti\`, campo \`maxUtenti\`.\n\n` +
      `_Lasciare aperta questa issue: la usa il workflow \`iscritti.yml\`._\n\n${segno(iscritti, chiuseOra)}`,
  });
  console.log(`creata la issue #${issue.number}`);
  prima = { n: iscritti, chiuse: chiuseOra };
} else {
  // L'API dei commenti li dà SEMPRE dal più vecchio (sort/direction non esistono): si legge l'ultima pagina
  // e si parte dal commento più recente.
  const pagina = Math.max(1, Math.ceil(issue.comments / 100));
  const commenti = (await github(`/issues/${issue.number}/comments?per_page=100&page=${pagina}`)).reverse();
  for (const testo of [...commenti.map((c) => c.body), issue.body]) {
    const m = SEGNO.exec(testo ?? "");
    if (m) {
      prima = { n: Number(m[1]), chiuse: m[2] === "chiuse" };
      break;
    }
  }
  prima ??= { n: iscritti, chiuse: chiuseOra };
  if (issue.state === "closed") await github(`/issues/${issue.number}`, { method: "PATCH", body: JSON.stringify({ state: "open" }) });
}

// ------------------------------------------------------------------ registrazioni aperte/chiuse

let chiuse = chiuseOra;
if (daChiudere !== chiuseOra) {
  await google(`${CONFIG_AUTH}?updateMask=client.permissions.disabledUserSignup`, {
    method: "PATCH",
    body: JSON.stringify({ client: { permissions: { disabledUserSignup: daChiudere } } }),
  });
  chiuse = daChiudere;
  console.log(`registrazioni ${chiuse ? "chiuse" : "riaperte"}`);
}

// ------------------------------------------------------------------ commento se è cambiato qualcosa

const righe = [];
const diff = iscritti - prima.n;
if (diff > 0) righe.push(diff === 1 ? `🎉 **Nuovo iscritto!** Ora siete **${iscritti}**.` : `🎉 **${diff} nuovi iscritti!** Ora siete **${iscritti}**.`);
if (diff < 0) righe.push(`👋 ${-diff === 1 ? "Un utente ha" : `${-diff} utenti hanno`} eliminato l'account. Ora siete **${iscritti}**.`);
if (chiuse !== prima.chiuse) {
  righe.push(
    chiuse
      ? `🔒 **Registrazioni chiuse**: raggiunto il limite di ${maxUtenti} iscritti. Per aprirne altre, alza \`maxUtenti\` in \`config/limiti\`.`
      : `🔓 **Registrazioni riaperte**: ${iscritti} iscritti su un massimo di ${maxUtenti}.`,
  );
}
if (righe.length) {
  await post(`/issues/${issue.number}/comments`, { body: `${righe.join("\n\n")}\n\n${segno(iscritti, chiuse)}` });
  console.log("commento aggiunto");
}

// ------------------------------------------------------------------ soglie

const giaAperte = new Set((await tutte(ETICHETTA_SOGLIA)).map((i) => i.title));
for (const s of SOGLIE.filter((s) => iscritti >= s)) {
  const titolo = `🎉 Pasta Madre ha raggiunto ${s} iscritti`;
  if (giaAperte.has(titolo)) continue;
  await post("/issues", {
    title: titolo,
    labels: [ETICHETTA_SOGLIA],
    assignees: [PROPRIETARIO],
    body: `Il sito ha **${iscritti}** iscritti (soglia: ${s}). Limite attuale: ${maxUtenti}.\n\nChiudi pure questa issue quando l'hai letta.`,
  });
  console.log(`soglia ${s}: issue aperta`);
}
