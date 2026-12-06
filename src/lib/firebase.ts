import { initializeApp } from "firebase/app";
import { ReCaptchaV3Provider, initializeAppCheck } from "firebase/app-check";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import {
  connectFirestoreEmulator,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

// La configurazione web di Firebase NON è segreta (arriva comunque al browser di ogni visitatore):
// la sicurezza dei dati sta nelle regole Firestore (firestore.rules), nei domini autorizzati e in App Check.
// Non è nel repository: arriva dalle variabili d'ambiente (.env.local in locale, secret di GitHub Actions in produzione).
const env = import.meta.env;

export const usaEmulatori = env.VITE_USE_EMULATORS === "true";
export const configurato = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID);

const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY || "manca",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID || "manca",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});

if (env.VITE_RECAPTCHA_SITE_KEY && !usaEmulatori) {
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(env.VITE_RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
}

export const auth = getAuth(app);
auth.languageCode = "it";

function creaFirestore() {
  try {
    // Cache persistente: il sito funziona anche senza rete e sincronizza appena torna.
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    return initializeFirestore(app, { localCache: memoryLocalCache() });
  }
}
export const db = creaFirestore();

if (usaEmulatori) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

export const emailContatto: string = env.VITE_CONTACT_EMAIL || "";
