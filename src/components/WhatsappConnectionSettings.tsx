import { Loader2, LogOut, QrCode, RefreshCw, Smartphone } from "lucide-react";
import { useWhatsappConnection } from "../hooks/useWhatsappConnection";
import { WhatsappStatus } from "../services/whatsappService";

const STATUS_INFO: Record<WhatsappStatus, { label: string; className: string }> = {
  WORKING: { label: "Conectado", className: "bg-emerald-900/40 text-emerald-400" },
  SCAN_QR_CODE: { label: "Aguardando leitura do QR Code", className: "bg-amber-900/40 text-amber-400" },
  STARTING: { label: "Iniciando...", className: "bg-amber-900/40 text-amber-400" },
  STOPPED: { label: "Desconectado", className: "bg-neutral-800 text-neutral-400" },
  FAILED: { label: "Falha na conexão", className: "bg-red-900/40 text-red-400" },
};

/** "5521999999999@c.us" -> "+5521999999999" */
function formatPhone(whatsappId: string) {
  return `+${whatsappId.split("@")[0]}`;
}

const buttonBase =
  "flex items-center justify-center rounded-xl px-4 py-3 text-sm font-bold transition-colors disabled:opacity-50";

/**
 * Seção do admin para conectar o WhatsApp da barbearia (WAHA) lendo um QR Code.
 * É este número que o n8n usa para enviar as mensagens da fila e das campanhas.
 */
export default function WhatsappConnectionSettings() {
  const { session, qrCode, loading, processing, error, refreshStatus, runAction } =
    useWhatsappConnection();

  const status = session?.status;
  const statusInfo = status ? STATUS_INFO[status] : null;
  const isConnected = status === "WORKING";
  const isConnecting = status === "STARTING" || status === "SCAN_QR_CODE";

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Smartphone className="h-6 w-6 text-emerald-600" />
          <h2 className="text-xl font-bold text-white">Conexão do WhatsApp</h2>
        </div>
        <button
          onClick={refreshStatus}
          disabled={loading || processing}
          title="Atualizar status"
          className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white disabled:opacity-50 transition-colors"
        >
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>

      <div className="rounded-2xl bg-neutral-900 p-6 shadow-sm border border-neutral-800 space-y-4">
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
          </div>
        ) : (
          <>
            {statusInfo && (
              <div className="flex flex-wrap items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${statusInfo.className}`}>
                  {statusInfo.label}
                </span>
                {isConnected && session?.me && (
                  <span className="text-sm text-neutral-300">
                    {session.me.pushName ? `${session.me.pushName} · ` : ""}
                    {formatPhone(session.me.id)}
                  </span>
                )}
              </div>
            )}

            {error && <p className="text-sm font-medium text-red-500">{error}</p>}

            {status === "SCAN_QR_CODE" && (
              <div className="flex flex-col items-center gap-3 py-2">
                {qrCode ? (
                  <img
                    src={qrCode}
                    alt="QR Code para conectar o WhatsApp"
                    className="h-64 w-64 rounded-xl bg-white p-2"
                  />
                ) : (
                  <div className="flex h-64 w-64 items-center justify-center rounded-xl bg-neutral-800">
                    <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
                  </div>
                )}
                <p className="max-w-sm text-center text-sm text-neutral-400">
                  No celular da barbearia, abra o WhatsApp, toque em{" "}
                  <strong>Aparelhos conectados</strong> &gt;{" "}
                  <strong>Conectar um aparelho</strong> e aponte para este QR Code.
                </p>
              </div>
            )}

            {status === "STARTING" && (
              <div className="flex items-center justify-center gap-2 py-4 text-sm text-neutral-400">
                <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                Preparando a conexão...
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              {!isConnected && !isConnecting && (
                <button
                  onClick={() => runAction("connect")}
                  disabled={processing}
                  className={`${buttonBase} bg-emerald-600 text-white hover:bg-emerald-700`}
                >
                  {processing ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <QrCode className="mr-2 h-4 w-4" />
                  )}
                  Conectar WhatsApp
                </button>
              )}

              {(isConnected || isConnecting) && (
                <button
                  onClick={() => runAction("connect")}
                  disabled={processing}
                  className={`${buttonBase} bg-neutral-700 text-neutral-200 hover:bg-neutral-600`}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Reiniciar conexão
                </button>
              )}

              {isConnected && (
                <button
                  onClick={() => {
                    if (confirm("Desconectar o WhatsApp? As mensagens da fila param de sair até conectar de novo.")) {
                      runAction("logout");
                    }
                  }}
                  disabled={processing}
                  className={`${buttonBase} text-red-400 hover:bg-red-900/20`}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Desconectar
                </button>
              )}
            </div>

            <p className="text-xs text-neutral-500">
              Este é o número que envia as mensagens da fila, das campanhas e do
              assistente virtual.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
