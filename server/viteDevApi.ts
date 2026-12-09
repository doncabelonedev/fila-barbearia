import fs from "node:fs";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

/**
 * Em produção a Vercel transforma cada arquivo de /api em uma função.
 * No `npm run dev` o Vite não faz isso: este plugin imita a Vercel,
 * chamando o GET/POST exportado pelo arquivo correspondente.
 *   /api/whatsapp     -> api/whatsapp/index.ts (ou api/whatsapp.ts)
 *   /api/whatsapp/qr  -> api/whatsapp/qr.ts
 */
export function devApiPlugin(): Plugin {
  return {
    name: "dev-api",
    configureServer(server) {
      server.middlewares.use("/api", async (req, res, next) => {
        const file = resolveApiFile(server.config.root, req.url ?? "/");
        if (!file) return next();

        try {
          const module = await server.ssrLoadModule(file);
          const handler = module[req.method ?? "GET"];
          if (typeof handler !== "function") {
            res.statusCode = 405;
            return res.end();
          }
          const response: Response = await handler(await toRequest(req));
          await sendResponse(response, res);
        } catch (error) {
          server.ssrFixStacktrace(error as Error);
          console.error(error);
          res.statusCode = 500;
          res.end();
        }
      });
    },
  };
}

function resolveApiFile(root: string, url: string): string | null {
  const route = url.split("?")[0].replace(/\/+$/, "");
  const apiDir = path.join(root, "api");
  const base = path.join(apiDir, route);
  if (!base.startsWith(apiDir)) return null;
  const candidates = [`${base}.ts`, path.join(base, "index.ts")];
  return candidates.find((file) => fs.existsSync(file)) ?? null;
}

async function toRequest(req: IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const hasBody = req.method !== "GET" && req.method !== "HEAD";

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(key, value);
  }

  return new Request(`http://${req.headers.host}/api${req.url}`, {
    method: req.method,
    headers,
    body: hasBody && chunks.length ? Buffer.concat(chunks) : undefined,
  });
}

async function sendResponse(response: Response, res: ServerResponse) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(Buffer.from(await response.arrayBuffer()));
}
