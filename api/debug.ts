import type { VercelRequest, VercelResponse } from "@vercel/node";
import { manusData } from "./lib/manusData.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const users = (manusData as any)?.users || [];
    res.status(200).json({
      success: true,
      userCount: users.length,
      sampleUser: users[0] || null,
      dataType: typeof manusData,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack,
    });
  }
}
