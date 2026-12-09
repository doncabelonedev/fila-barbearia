import { WahaError } from "./waha.js";

/** Cabeçalho com o PIN do barbeiro, enviado pelo painel em toda chamada a /api. */
export const ADMIN_PIN_HEADER = "x-admin-pin";

export function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

/**
 * Mesmo PIN da tela de login do painel (VITE_ADMIN_PIN).
 * Devolve a resposta 401 quando o PIN não confere, ou null quando está liberado.
 */
export function rejectIfNotAdmin(request: Request): Response | null {
  const expectedPin = process.env.VITE_ADMIN_PIN || "1234";
  if (request.headers.get(ADMIN_PIN_HEADER) === expectedPin) return null;
  return json({ error: "Acesso não autorizado." }, 401);
}

export function errorResponse(error: unknown, fallbackMessage: string): Response {
  if (error instanceof WahaError) {
    // 401/403 do WAHA é problema na WAHA_API_KEY, não no PIN do barbeiro.
    if (error.status === 401 || error.status === 403) {
      // 500 (não 502): o WAHA está no ar, o aviso de "WhatsApp fora do ar" não deve aparecer.
      return json({ error: "WAHA recusou a chave de acesso (WAHA_API_KEY)." }, 500);
    }
    const status = error.status >= 400 && error.status < 600 ? error.status : 502;
    return json({ error: error.message }, status);
  }
  console.error(fallbackMessage, error);
  return json({ error: fallbackMessage }, 500);
}
