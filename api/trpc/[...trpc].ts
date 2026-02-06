import type { VercelRequest, VercelResponse } from "@vercel/node";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";

// Parse cookies from request
function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  return Object.fromEntries(
    cookieHeader.split(';').map(cookie => {
      const [key, ...val] = cookie.trim().split('=');
      return [key, val.join('=')];
    })
  );
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Dynamic import inside handler to catch errors properly
  let appRouter: any;
  let mockStore: any;
  
  try {
    const routersModule = await import("../lib/routers.js");
    const storeModule = await import("../lib/neonStore.js");
    appRouter = routersModule.appRouter;
    mockStore = storeModule.mockStore;
  } catch (e) {
    const initError = e instanceof Error ? e : new Error(String(e));
    console.error("[TRPC Handler] Init error:", initError);
    return res.status(500).json({
      error: "Server initialization failed",
      message: initError.message,
      stack: initError.stack,
    });
  }

  // Handle CORS
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Parse cookies and get user
  const cookies = parseCookies(req.headers.cookie);
  const mockUserId = cookies['mockUserId'];
  
  let user: any = null;
  if (mockUserId) {
    // DBから最新のユーザー情報を取得（slackUserId, slackUsernameを含む）
    user = await mockStore.getUserByIdAsync(parseInt(mockUserId, 10)) || null;
  }

  // Store for cookies to be set
  const cookiesToSet: Array<{ name: string; value: string; options: any }> = [];

  // Convert VercelRequest to standard Request for fetch handler
  const url = `https://${req.headers.host}${req.url}`;
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') {
      headers.set(key, value);
    } else if (Array.isArray(value)) {
      headers.set(key, value.join(', '));
    }
  }

  const fetchRequest = new Request(url, {
    method: req.method,
    headers,
    body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
  });

  const response = await fetchRequestHandler({
    endpoint: "/api/trpc",
    req: fetchRequest,
    router: appRouter,
    createContext: (): any => ({
      req,
      res: {
        cookie: (name: string, value: string, options: any) => {
          cookiesToSet.push({ name, value, options });
        },
        clearCookie: (name: string) => {
          cookiesToSet.push({ name, value: '', options: { maxAge: 0 } });
        },
      },
      user,
    }),
  });

  // Set cookies from context
  const cookieHeaders: string[] = [];
  for (const { name, value, options } of cookiesToSet) {
    const maxAge = options?.maxAge ? Math.floor(options.maxAge / 1000) : 0;
    const cookieStr = `${name}=${value}; Path=/; HttpOnly; Max-Age=${maxAge}; SameSite=Lax`;
    cookieHeaders.push(cookieStr);
  }
  if (cookieHeaders.length > 0) {
    res.setHeader('Set-Cookie', cookieHeaders);
  }

  // Copy headers from fetch response
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() !== 'set-cookie') {
      res.setHeader(key, value);
    }
  });

  // Send response
  res.status(response.status);
  const text = await response.text();
  res.send(text);
}
