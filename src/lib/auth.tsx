import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { eliminaTuttiIDati } from "./dati";
import { auth } from "./firebase";

interface StatoAuth {
  utente: User | null;
  caricamento: boolean;
}

const Ctx = createContext<StatoAuth>({ utente: null, caricamento: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [stato, setStato] = useState<StatoAuth>({ utente: null, caricamento: true });
  useEffect(() => onAuthStateChanged(auth, (u) => setStato({ utente: u, caricamento: false })), []);
  return <Ctx.Provider value={stato}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

const google = () => {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  return p;
};

export async function accediConGoogle() {
  try {
    await signInWithPopup(auth, google());
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      await signInWithRedirect(auth, google());
      return;
    }
    throw e;
  }
}

export async function accediConEmail(email: string, password: string) {
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registrati(nome: string, email: string, password: string) {
  const c = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (nome.trim()) await updateProfile(c.user, { displayName: nome.trim() });
  try {
    await sendEmailVerification(c.user);
  } catch {
    /* non bloccante */
  }
}

export async function recuperaPassword(email: string) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function esci() {
  await signOut(auth);
}

export function usaPassword(u: User) {
  return u.providerData.some((p) => p.providerId === "password");
}

/** Riconferma l'identità (Firebase la chiede per operazioni delicate come eliminare l'account). */
export async function riconferma(u: User, password?: string) {
  if (usaPassword(u) && password !== undefined) {
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email ?? "", password));
  } else {
    await reauthenticateWithPopup(u, google());
  }
}

export async function eliminaAccount(u: User) {
  await eliminaTuttiIDati(u.uid);
  await deleteUser(u);
}

const MESSAGGI: Record<string, string> = {
  "auth/invalid-email": "L'indirizzo email non è valido.",
  "auth/missing-email": "Scrivi il tuo indirizzo email.",
  "auth/missing-password": "Scrivi la password.",
  "auth/invalid-credential": "Email o password non corretti.",
  "auth/wrong-password": "Password non corretta.",
  "auth/user-not-found": "Non c'è nessun account con questa email.",
  "auth/email-already-in-use": "Esiste già un account con questa email. Prova ad accedere.",
  "auth/weak-password": "La password è troppo corta: servono almeno 6 caratteri.",
  "auth/too-many-requests": "Troppi tentativi. Aspetta qualche minuto e riprova.",
  "auth/network-request-failed": "Connessione assente. Controlla la rete e riprova.",
  "auth/popup-closed-by-user": "Hai chiuso la finestra di Google prima di finire.",
  "auth/cancelled-popup-request": "Accesso annullato.",
  "auth/account-exists-with-different-credential":
    "Esiste già un account con questa email, creato in un altro modo. Accedi con email e password.",
  "auth/requires-recent-login": "Per sicurezza devi confermare di nuovo la tua identità.",
  "auth/unauthorized-domain": "Questo sito non è autorizzato all'accesso. Avvisa chi lo gestisce.",
  "auth/operation-not-allowed": "Questo metodo di accesso non è attivo.",
};

export function messaggioErrore(e: unknown): string {
  const code = (e as { code?: string })?.code ?? "";
  return MESSAGGI[code] ?? "Qualcosa è andato storto. Riprova tra poco.";
}
