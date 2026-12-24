import {
  clearQueueSession,
  getCustomerId,
  getQueueId,
  setQueueSession,
} from "./storage";
import { QueueItem, supabase } from "./supabase";

export type ActiveQueueEntry = Pick<QueueItem, "id" | "code"> & {
  status: "waiting" | "serving";
};

const ACTIVE_STATUSES = ["waiting", "serving"];

/** Rede de celular pode deixar a consulta pendurada; depois disso conta como erro. */
const LOOKUP_TIMEOUT_MS = 8000;

/** Entrada ativa em que `column` = `value`. Lanca erro se a consulta falhar. */
async function findActiveEntryBy(
  column: "id" | "customer_id",
  value: string,
): Promise<ActiveQueueEntry | null> {
  const { data, error } = await supabase
    .from("queue")
    .select("id, code, status")
    .eq(column, value)
    .in("status", ACTIVE_STATUSES)
    .order("position", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export function findActiveEntryByCustomer(
  customerId: string,
): Promise<ActiveQueueEntry | null> {
  return findActiveEntryBy("customer_id", customerId);
}

/** Este navegador ja entrou na fila alguma vez? */
export function isKnownDevice(): boolean {
  return Boolean(getQueueId() || getCustomerId());
}

/**
 * Descobre se o dono deste navegador esta na fila e atualiza a sessao salva.
 *
 * Procura primeiro pela entrada salva e depois pela pessoa, porque o barbeiro
 * pode ter removido e adicionado o cliente de novo (a entrada muda de id).
 *
 * Retorna null se ele nao esta na fila. Lanca erro se nao deu para saber (sem
 * rede): nesse caso a sessao salva fica intacta.
 */
export async function restoreActiveEntry(): Promise<ActiveQueueEntry | null> {
  const queueId = getQueueId();
  const customerId = getCustomerId();

  const entry = await withTimeout(findSavedEntry(queueId, customerId));

  // O cliente entrou na fila durante a consulta: a sessao nova prevalece.
  if (getQueueId() !== queueId) return restoreActiveEntry();

  if (entry) setQueueSession(entry.id, entry.code);
  else clearQueueSession();
  return entry;
}

async function findSavedEntry(
  queueId: string | null,
  customerId: string | null,
): Promise<ActiveQueueEntry | null> {
  const savedEntry = queueId ? await findActiveEntryBy("id", queueId) : null;
  if (savedEntry || !customerId) return savedEntry;
  return findActiveEntryByCustomer(customerId);
}

function withTimeout<T>(lookup: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("Tempo esgotado ao consultar a fila.")),
      LOOKUP_TIMEOUT_MS,
    );
  });
  return Promise.race([lookup, timeout]).finally(() => clearTimeout(timer));
}
