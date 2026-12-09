import { AlertTriangle } from "lucide-react";
import { useWhatsappOffline } from "../../hooks/useWhatsappOffline";

interface WhatsappOfflineWarningProps {
  onOpenSettings: () => void;
}

/** Faixa de alerta no painel quando o WhatsApp da barbearia está fora do ar. */
export default function WhatsappOfflineWarning({ onOpenSettings }: WhatsappOfflineWarningProps) {
  const offline = useWhatsappOffline();
  if (!offline) return null;

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-amber-700 bg-amber-900/30 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />
        <div>
          <p className="font-bold text-amber-300">WhatsApp fora do ar</p>
          <p className="text-sm text-amber-200/80">
            Os clientes não estão recebendo as mensagens da fila. Reconecte o
            WhatsApp nas Configurações.
          </p>
        </div>
      </div>
      <button
        onClick={onOpenSettings}
        className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700 transition-colors"
      >
        Reconectar
      </button>
    </div>
  );
}
