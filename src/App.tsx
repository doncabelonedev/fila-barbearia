import { Loader2 } from "lucide-react";
import React, { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  ActiveQueueEntry,
  isKnownDevice,
  restoreActiveEntry,
} from "./lib/activeQueueEntry";
import Home from "./pages/Home";
import QueueStatus from "./pages/QueueStatus";
import InService from "./pages/InService";
import AdminDashboard from "./pages/AdminDashboard";
import AdminSettings from "./pages/AdminSettings";
import AdminHistory from "./pages/AdminHistory";
import AdminCampaigns from "./pages/AdminCampaigns";
import AdminClients from "./pages/AdminClients";
import { Toaster } from "react-hot-toast";
import { ShopSettingsProvider } from "./hooks/useShopSettings";
import { BarberServicesProvider } from "./hooks/useBarberServices";
import SiteMarquee from "./components/marquee/SiteMarquee";
import SeasonalEffects from "./components/seasonal/SeasonalEffects";

function AppContent() {
  return (
    <Router>
      <BarberServicesProvider>
        <SessionManager>
          <div className="min-h-screen font-sans transition-colors duration-300 bg-neutral-950 text-neutral-50">
            <SiteMarquee />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/queue" element={<QueueStatus />} />
              <Route path="/in-service" element={<InService />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/settings" element={<AdminSettings />} />
              <Route path="/admin/history" element={<AdminHistory />} />
              <Route path="/admin/campaigns" element={<AdminCampaigns />} />
              <Route path="/admin/clients" element={<AdminClients />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <SeasonalEffects />
          </div>
        </SessionManager>
      </BarberServicesProvider>
    </Router>
  );
}

/** Intervalo entre tentativas quando a consulta da sessao falha (sem rede). */
const SESSION_RETRY_MS = 3000;

/** Tela em que o cliente deve estar, conforme a entrada dele na fila. */
function pathForEntry(entry: ActiveQueueEntry | null): string {
  if (!entry) return "/";
  return entry.status === "serving" ? "/in-service" : "/queue";
}

/**
 * Mantem o cliente "logado" na fila: ao voltar ao site, leva para a tela certa.
 * Navegador que ja entrou na fila so ve a home depois de confirmado que o
 * cliente nao esta mais nela. Sem rede, continua tentando.
 */
function SessionManager({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isAdminArea = pathname.startsWith("/admin");
  const [isSessionChecked, setIsSessionChecked] = useState(
    () => !isKnownDevice(),
  );

  useEffect(() => {
    if (isAdminArea) return;

    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    async function checkSession() {
      clearTimeout(retryTimer);
      if (!isKnownDevice()) {
        setIsSessionChecked(true);
        return;
      }

      try {
        const expectedPath = pathForEntry(await restoreActiveEntry());
        if (cancelled) return;

        // Ao mudar de tela este efeito roda de novo e so entao libera a pagina,
        // para a home nao piscar antes do redirecionamento.
        if (pathname !== expectedPath) navigate(expectedPath, { replace: true });
        else setIsSessionChecked(true);
      } catch (error) {
        console.warn("Falha ao verificar a sessao, tentando de novo:", error);
        if (cancelled) return;
        clearTimeout(retryTimer);
        retryTimer = setTimeout(checkSession, SESSION_RETRY_MS);
      }
    }

    checkSession();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") checkSession();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [pathname, isAdminArea, navigate]);

  if (!isAdminArea && !isSessionChecked) return <SessionLoading />;
  return <>{children}</>;
}

function SessionLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center space-y-4 bg-neutral-950">
      <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      <p className="animate-pulse font-medium text-neutral-400">
        Verificando seu lugar na fila...
      </p>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Toaster position="top-center" />
      <ShopSettingsProvider>
        <AppContent />
      </ShopSettingsProvider>
    </>
  );
}
