import type { VercelRequest, VercelResponse } from "@vercel/node";
import { mockStore } from "./lib/mockStore.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const users = mockStore.users;
    res.status(200).json({
      success: true,
      userCount: users.length,
      users: users.map(u => ({
        id: u.id,
        name: u.name,
        displayName: u.displayName,
        email: u.email,
        position: u.position,
      })),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack,
    });
  }
}
