import { useEffect, useState } from "react";
import { WhatsappApiError, whatsappService } from "../services/whatsappService";

const CHECK_INTERVAL_MS = 60_000;

/** Status HTTP de /api/whatsapp que significam "servidor WAHA não respondeu". */
const WAHA_UNREACHABLE_STATUS = [502, 504];

/**
 * Diz se o WhatsApp da barbearia está realmente fora do ar, checando a cada 1 min.
 * Fora do ar = sessão do WAHA não está WORKING, ou o servidor WAHA não responde.
 * "STARTING" não conta (reconexão em andamento), nem falhas que não são do WhatsApp
 * (WAHA não configurado, PIN ausente, rede do próprio painel): nesses casos não há aviso.
 */
export function useWhatsappOffline(): boolean {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      try {
        const { status } = await whatsappService.getSession();
        if (!cancelled) setOffline(status !== "WORKING" && status !== "STARTING");
      } catch (error) {
        if (cancelled) return;
        setOffline(
          error instanceof WhatsappApiError &&
            WAHA_UNREACHABLE_STATUS.includes(error.status),
        );
      }
    };

    check();
    const timer = setInterval(check, CHECK_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return offline;
}
