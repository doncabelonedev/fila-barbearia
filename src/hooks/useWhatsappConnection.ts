import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  WhatsappAction,
  WhatsappSession,
  whatsappService,
} from "../services/whatsappService";

/** Conectando / aguardando leitura do QR: consulta rápida para pegar a mudança. */
const POLL_CONNECTING_MS = 2_000;
/** Conectado: só confirma de tempos em tempos que continua de pé. */
const POLL_CONNECTED_MS = 15_000;
/** O QR do WhatsApp expira em ~20 s; busca um novo nesse ritmo. */
const QR_REFRESH_MS = 20_000;

const ACTION_MESSAGES: Record<WhatsappAction, string> = {
  connect: "Iniciando conexão. Aguarde o QR Code...",
  logout: "WhatsApp desconectado.",
};

/**
 * Estado da conexão do WhatsApp (sessão única no WAHA).
 * - Faz polling do status enquanto conectando ou conectado.
 * - Em SCAN_QR_CODE busca e renova o QR Code automaticamente.
 * - Avisa com toast quando o pareamento termina (vira WORKING).
 */
export function useWhatsappConnection() {
  const [session, setSession] = useState<WhatsappSession | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const status = session?.status;
  const previousStatus = useRef(status);

  const refreshStatus = useCallback(async () => {
    try {
      setSession(await whatsappService.getSession());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao consultar o WhatsApp.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Polling do status conforme a fase da conexão.
  useEffect(() => {
    if (status !== "STARTING" && status !== "SCAN_QR_CODE" && status !== "WORKING") {
      return;
    }
    const interval = status === "WORKING" ? POLL_CONNECTED_MS : POLL_CONNECTING_MS;
    const timer = setInterval(refreshStatus, interval);
    return () => clearInterval(timer);
  }, [status, refreshStatus]);

  // QR Code: busca ao entrar em SCAN_QR_CODE e renova enquanto estiver lá.
  useEffect(() => {
    if (status !== "SCAN_QR_CODE") {
      setQrCode(null);
      return;
    }
    let cancelled = false;
    const loadQr = () =>
      whatsappService
        .getQrCodeImage()
        .then((image) => !cancelled && setQrCode(image))
        .catch(() => {
          // QR some quando o celular leu e está pareando: o polling do status resolve.
        });

    loadQr();
    const timer = setInterval(loadQr, QR_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [status]);

  // Aviso de conexão concluída.
  useEffect(() => {
    if (previousStatus.current && previousStatus.current !== "WORKING" && status === "WORKING") {
      toast.success("WhatsApp conectado!");
    }
    previousStatus.current = status;
  }, [status]);

  const runAction = useCallback(async (action: WhatsappAction) => {
    setProcessing(true);
    setError(null);
    try {
      await whatsappService.runAction(action);
      toast(ACTION_MESSAGES[action]);
      // A resposta do WAHA para cada ação varia; o status real vem da consulta.
      await refreshStatus();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao executar a ação.";
      setError(message);
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  }, [refreshStatus]);

  return { session, qrCode, loading, processing, error, refreshStatus, runAction };
}
