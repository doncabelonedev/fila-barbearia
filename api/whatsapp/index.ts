import { errorResponse, json, rejectIfNotAdmin } from "../../server/apiResponse.js";
import { connectSession, getSession, logoutSession } from "../../server/waha.js";

/**
 * /api/whatsapp
 * GET  -> status da sessão do WhatsApp no WAHA
 * POST -> { action: "connect" | "logout" }
 */

export async function GET(request: Request): Promise<Response> {
  const denied = rejectIfNotAdmin(request);
  if (denied) return denied;

  try {
    return json(await getSession());
  } catch (error) {
    return errorResponse(error, "Erro inesperado ao consultar o WAHA.");
  }
}

const ACTIONS = {
  connect: connectSession,
  logout: logoutSession,
} as const;

export async function POST(request: Request): Promise<Response> {
  const denied = rejectIfNotAdmin(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const action = ACTIONS[body?.action as keyof typeof ACTIONS];
  if (!action) return json({ error: "Ação inválida." }, 400);

  try {
    await action();
    // Só confirma: a resposta do WAHA traz a config (webhooks), que não vai ao navegador.
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error, "Erro inesperado ao executar ação no WAHA.");
  }
}
