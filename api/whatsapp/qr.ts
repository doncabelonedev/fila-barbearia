import { errorResponse, json, rejectIfNotAdmin } from "../../server/apiResponse.js";
import { getQrCode } from "../../server/waha.js";

/** GET /api/whatsapp/qr -> { mimetype, data } (imagem base64 do QR Code) */
export async function GET(request: Request): Promise<Response> {
  const denied = rejectIfNotAdmin(request);
  if (denied) return denied;

  try {
    return json(await getQrCode());
  } catch (error) {
    return errorResponse(error, "Erro inesperado ao obter o QR Code.");
  }
}
