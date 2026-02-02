import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "../../server/routers";
import type { User } from "../../server/schema";

// Mock user for serverless (production should use proper auth)
const mockUser: User | null = null;

// Simple context for serverless
const createServerlessContext = ({ req, res }: { req: any; res: any }) => {
  return {
    req,
    res,
    user: mockUser,
  };
};

// Create middleware
const trpcMiddleware = createExpressMiddleware({
  router: appRouter,
  createContext: createServerlessContext,
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Use the tRPC middleware
  return trpcMiddleware(req as any, res as any, () => {
    res.status(404).end();
  });
}
