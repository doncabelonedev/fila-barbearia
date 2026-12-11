/**
 * Cliente do WAHA (WhatsApp HTTP API) usado SOMENTE no servidor (funções em /api).
 * A API key do WAHA nunca vai para o navegador.
 *
 * A barbearia tem uma única conexão de WhatsApp: a sessão `WAHA_SESSION`
 * (padrão "default"), a mesma que os workflows do n8n usam para enviar.
 *
 * Documentação: https://waha.devlike.pro/swagger/
 */

const TIMEOUT_MS = 15_000;

/** Eventos que o WAHA envia para o n8n (agente de atendimento). */
const WEBHOOK_EVENTS = ["message", "message.any"];

export type WahaSessionStatus =
  | "STOPPED"
  | "STARTING"
  | "SCAN_QR_CODE"
  | "WORKING"
  | "FAILED";

export interface WahaSession {
  name: string;
  status: WahaSessionStatus;
  config?: Record<string, unknown> | null;
  me?: { id: string; pushName?: string | null } | null;
}

export interface WahaQrCode {
  mimetype: string;
  data: string;
}

export class WahaError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

function getConfig() {
  const url = process.env.WAHA_URL?.trim();
  if (!url) {
    throw new WahaError(
      "Integração WAHA não configurada (variável WAHA_URL ausente).",
      503,
    );
  }
  return {
    baseUrl: url.replace(/\/+$/, ""),
    apiKey: process.env.WAHA_API_KEY?.trim() ?? "",
    session: process.env.WAHA_SESSION?.trim() || "default",
    webhookUrl: process.env.WAHA_WEBHOOK_URL?.trim() ?? "",
  };
}

function sessionPath() {
  return encodeURIComponent(getConfig().session);
}

/**
 * Config usada só quando a sessão precisa ser CRIADA e não havia config anterior.
 * Sem WAHA_WEBHOOK_URL devolve null (sessão criada sem webhook).
 */
function buildDefaultSessionConfig() {
  const { webhookUrl } = getConfig();
  if (!webhookUrl) return null;

  return {
    ignore: { status: true, groups: true, channels: true, broadcast: true },
    webhooks: [{ url: webhookUrl, events: WEBHOOK_EVENTS }],
  };
}

async function wahaFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { baseUrl, apiKey } = getConfig();

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (apiKey) headers.set("X-Api-Key", apiKey);
  if (init.body) headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new WahaError("Tempo esgotado ao falar com o servidor WAHA.", 504);
    }
    // A causa real (DNS, certificado, firewall...) fica só no log do servidor,
    // para não expor detalhes da infraestrutura no navegador.
    console.error("Falha ao conectar no WAHA:", error);
    throw new WahaError("Não foi possível conectar ao servidor WAHA.", 502);
  }

  const text = await response.text();
  const body = text ? safeJson(text) : {};

  if (!response.ok) {
    const detail = body?.message || body?.error;
    throw new WahaError(
      typeof detail === "string" ? detail : `Erro ${response.status} no WAHA.`,
      response.status,
    );
  }

  return body as T;
}

function safeJson(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function isNotFound(error: unknown) {
  return error instanceof WahaError && error.status === 404;
}

/** Sessão como está no WAHA, ou null se ela não existe lá. */
async function findSession(): Promise<WahaSession | null> {
  try {
    return await wahaFetch<WahaSession>(`/api/sessions/${sessionPath()}`);
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

/** Status da sessão para a tela. Sessão inexistente no WAHA aparece como STOPPED. */
export async function getSession(): Promise<WahaSession> {
  const session = await findSession();
  const { name, status, me } = session ?? {
    name: getConfig().session,
    status: "STOPPED" as const,
    me: null,
  };
  // Só o necessário: a config (webhooks) não vai para o navegador.
  return { name, status, me };
}

/** QR Code (base64) para parear. Só existe com a sessão em SCAN_QR_CODE. */
export function getQrCode(): Promise<WahaQrCode> {
  return wahaFetch<WahaQrCode>(`/api/${sessionPath()}/auth/qr?format=image`);
}

async function createSession(
  config: Record<string, unknown> | null,
): Promise<WahaSession> {
  return wahaFetch<WahaSession>("/api/sessions", {
    method: "POST",
    body: JSON.stringify({
      name: getConfig().session,
      start: true,
      ...(config ? { config } : {}),
    }),
  });
}

async function deleteSession(): Promise<void> {
  try {
    await wahaFetch(`/api/sessions/${sessionPath()}`, { method: "DELETE" });
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }
}

/**
 * Conecta (ou reconecta) a sessão. Serve para "Conectar" e "Reiniciar".
 * - sessão existe: só reinicia, sem mexer na config (webhooks etc. continuam iguais);
 * - sessão não existe: cria já iniciada com a config padrão (WAHA_WEBHOOK_URL);
 * - sessão em FAILED: apaga e recria com a MESMA config que tinha.
 * Depois disso o WAHA vai para SCAN_QR_CODE (ou WORKING, se já pareada).
 */
export async function connectSession(): Promise<WahaSession> {
  const current = await findSession();

  if (current && current.status !== "FAILED") {
    try {
      const session = await wahaFetch<WahaSession>(
        `/api/sessions/${sessionPath()}/restart`,
        { method: "POST" },
      );
      if (session?.status !== "FAILED") return session;
    } catch (error) {
      // 404/422 = sessão sumiu ou não aceita restart: recria do zero.
      const canRecreate =
        isNotFound(error) || (error instanceof WahaError && error.status === 422);
      if (!canRecreate) throw error;
    }
  }

  const config = current?.config ?? buildDefaultSessionConfig();
  await deleteSession();
  return createSession(config);
}

/** Desloga o número do WhatsApp. Para usar outro número, conecte de novo. */
export function logoutSession(): Promise<WahaSession> {
  return wahaFetch<WahaSession>(`/api/sessions/${sessionPath()}/logout`, {
    method: "POST",
  });
}
