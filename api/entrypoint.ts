import dotenv from "dotenv";
dotenv.config();

import app from "../server/src/app.js";
import { connectDB } from "../server/src/config/db.js";

let isConnected = false;

export default async function handler(req: any, res: any) {
  try {
    if (!isConnected) {
      await connectDB().catch((e) => console.error("connectDB error:", e));
      isConnected = true;
    }
  } catch (err) {
    console.error("Vercel DB connection error:", err);
  }
  return app(req, res);
}
