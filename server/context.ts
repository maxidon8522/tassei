import type { Request, Response } from "express";
import type { User } from "./schema";

// 開発環境フラグ（NODE_ENV が未設定または development の場合は開発環境とみなす）
const isDevelopment = !process.env.NODE_ENV || process.env.NODE_ENV === "development";

export async function createContext({ req, res }: { req: Request; res: Response }) {
  // Get user from session/cookie if exists
  const sessionToken = req.cookies?.session;
  
  let user: User | null = null;
  
  // 開発環境用: アドミンユーザーとしてモックログイン
  if (isDevelopment) {
    user = {
      id: 1,
      openId: "dev-admin-001",
      name: "Admin User",
      email: "admin@example.com",
      loginMethod: "dev",
      role: "admin",
      position: "ceo",
      teamId: 1,
      displayName: "管理者",
      avatarUrl: null,
      department: "経営企画部",
      jobTitle: "CEO",
      bio: "開発用アドミンユーザー",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    };
  } else if (sessionToken) {
    try {
      // Verify session and get user
      // This is a simplified version - implement proper session management
      // user = await getUserFromSession(sessionToken);
    } catch (error) {
      console.error("[Context] Error getting user from session:", error);
    }
  }

  return {
    req,
    res,
    user,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
