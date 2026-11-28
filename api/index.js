import app from "../server/dist/app.js";
import { connectDB } from "../server/dist/config/db.js";

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error("MongoDB connection error in Vercel handler:", err);
  }
  return app(req, res);
}
