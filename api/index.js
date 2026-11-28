import app from "../server/dist/app.js";
import { connectDB } from "../server/dist/config/db.js";

export default async function handler(req, res) {
  try {
    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error("Vercel Serverless Function Error:", err);
    if (!res.headersSent) {
      res.status(500).json({
        error: "Internal Server Error in Serverless Function",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }
}
