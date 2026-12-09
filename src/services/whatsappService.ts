/**
 * Conexão do WhatsApp da barbearia (WAHA), pela tela de Configurações.
 *
 * O navegador nunca fala direto com o WAHA: chama as funções em /api/whatsapp,
 * que guardam a API key no servidor e conferem o PIN do barbeiro.
 */

export const ADMIN_PIN_STORAGE_KEY = "barber_admin_pin";

export type WhatsappStatus =
  | "STOPPED"
  | "STARTING"
  | "SCAN_QR_CODE"
  | "WORKING"
  | "FAILED";

export type WhatsappSession = {
  name: string;
  status: WhatsappStatus;
  me?: { id: string; pushName?: string | null } | null;
};

export type WhatsappAction = "connect" | "logout";

type QrCode = { mimetype: string; data: string };

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/whatsapp${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-admin-pin": sessionStorage.getItem(ADMIN_PIN_STORAGE_KEY) ?? "",
    },
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sessão expirada. Saia e entre de novo com o PIN.");
    }
    throw new Error(body?.error || `Erro ${response.status} ao falar com o WhatsApp.`);
  }
  return body as T;
}

function getSession() {
  return request<WhatsappSession>("");
}

/** QR Code pronto para usar no `src` de uma <img>. */
async function getQrCodeImage(): Promise<string> {
  const qr = await request<QrCode>("/qr");
  return `data:${qr.mimetype || "image/png"};base64,${qr.data}`;
}

function runAction(action: WhatsappAction) {
  return request<WhatsappSession>("", {
    method: "POST",
    body: JSON.stringify({ action }),
  });
}

export const whatsappService = { getSession, getQrCodeImage, runAction };
