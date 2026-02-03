import type { VercelRequest, VercelResponse } from "@vercel/node";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "../lib/routers.js";

export const config = {
  runtime: 'edge',
};

export default async function handler(request: Request) {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext: () => ({
      req: {} as any,
      res: {} as any,
      user: null,
    }),
  });
}
