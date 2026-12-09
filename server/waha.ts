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
const WEBHOOK_EVENTS = ["message"];

export type WahaSessionStatus =
  | "STOPPED"
  | "STARTING"
  | "SCAN_QR_CODE"
  | "WORKING"
  | "FAILED";

export interface WahaSession {
  name: string;
  status: WahaSessionStatus;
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
 * Config enviada ao criar/reiniciar a sessão.
 * Sem WAHA_WEBHOOK_URL devolve null: a config atual da sessão no WAHA
 * não é tocada, para não apagar um webhook cadastrado direto no WAHA.
 */
function buildSessionConfig() {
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

/** Status da sessão. Sessão inexistente no WAHA aparece como STOPPED. */
export async function getSession(): Promise<WahaSession> {
  try {
    return await wahaFetch<WahaSession>(`/api/sessions/${sessionPath()}`);
  } catch (error) {
    if (isNotFound(error)) {
      return { name: getConfig().session, status: "STOPPED", me: null };
    }
    throw error;
  }
}

/** QR Code (base64) para parear. Só existe com a sessão em SCAN_QR_CODE. */
export function getQrCode(): Promise<WahaQrCode> {
  return wahaFetch<WahaQrCode>(`/api/${sessionPath()}/auth/qr?format=image`);
}

async function createSession(): Promise<WahaSession> {
  const config = buildSessionConfig();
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
 * - sessão existe: atualiza a config (se houver) e reinicia;
 * - sessão não existe: cria já iniciada;
 * - sessão em FAILED: apaga e cria de novo.
 * Depois disso o WAHA vai para SCAN_QR_CODE (ou WORKING, se já pareada).
 */
export async function connectSession(): Promise<WahaSession> {
  const config = buildSessionConfig();
  try {
    if (config) {
      await wahaFetch(`/api/sessions/${sessionPath()}`, {
        method: "PUT",
        body: JSON.stringify({ config }),
      });
    }
    const session = await wahaFetch<WahaSession>(
      `/api/sessions/${sessionPath()}/restart`,
      { method: "POST" },
    );
    if (session?.status !== "FAILED") return session;
  } catch (error) {
    // 422 = sessão em estado que não aceita restart: recria do zero.
    const canRecreate =
      isNotFound(error) || (error instanceof WahaError && error.status === 422);
    if (!canRecreate) throw error;
  }

  await deleteSession();
  return createSession();
}

/** Desloga o número do WhatsApp. Para usar outro número, conecte de novo. */
export function logoutSession(): Promise<WahaSession> {
  return wahaFetch<WahaSession>(`/api/sessions/${sessionPath()}/logout`, {
    method: "POST",
  });
}
