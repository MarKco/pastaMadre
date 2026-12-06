import { lazy, Suspense, type ReactNode } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Aggiornamento } from "./components/Aggiornamento";
import { Caricamento } from "./components/ui";
import { AuthProvider, useAuth } from "./lib/auth";
import Accedi from "./pages/Accedi";
import Oggi from "./pages/Oggi";

const Cucina = lazy(() => import("./pages/Cucina"));
const Contrario = lazy(() => import("./pages/Contrario"));
const Impostazioni = lazy(() => import("./pages/Impostazioni"));
const Preferiti = lazy(() => import("./pages/Preferiti"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Guida = lazy(() => import("./pages/Guida"));
const Storico = lazy(() => import("./pages/Storico").then((m) => ({ default: m.Storico })));
const GiornataPassata = lazy(() => import("./pages/Storico").then((m) => ({ default: m.GiornataPassata })));

function Protetta({ children }: { children: ReactNode }) {
  const { utente, caricamento } = useAuth();
  const dove = useLocation();
  if (caricamento) return <Caricamento />;
  if (!utente) return <Navigate to="/accedi" replace state={{ da: dove.pathname }} />;
  return <Layout>{children}</Layout>;
}

/** Pagine pubbliche: con la navigazione se l'utente è dentro, senza se non lo è. */
function Pubblica({ children }: { children: ReactNode }) {
  const { utente, caricamento } = useAuth();
  if (caricamento) return <Caricamento />;
  return <Layout navigazione={Boolean(utente)}>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Suspense fallback={<Caricamento />}>
          <Routes>
            <Route path="/accedi" element={<Pubblica><Accedi /></Pubblica>} />
            <Route path="/privacy" element={<Pubblica><Privacy /></Pubblica>} />
            <Route path="/guida" element={<Pubblica><Guida /></Pubblica>} />
            <Route path="/" element={<Protetta><Oggi /></Protetta>} />
            <Route path="/cucina" element={<Protetta><Cucina /></Protetta>} />
            <Route path="/contrario" element={<Protetta><Contrario /></Protetta>} />
            <Route path="/storico" element={<Protetta><Storico /></Protetta>} />
            <Route path="/storico/:data" element={<Protetta><GiornataPassata /></Protetta>} />
            <Route path="/preferiti" element={<Protetta><Preferiti /></Protetta>} />
            <Route path="/impostazioni" element={<Protetta><Impostazioni /></Protetta>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <Aggiornamento />
      </HashRouter>
    </AuthProvider>
  );
}
