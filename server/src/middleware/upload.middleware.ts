import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";

const isVercel = Boolean(process.env.VERCEL);
const uploadDir = isVercel ? "/tmp/uploads" : (process.env.UPLOAD_DIR || "./uploads");
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (err) {
  console.warn("Could not create uploadDir (serverless read-only filesystem):", err);
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
    } catch {
      // ignore in read-only environment
    }
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueKey = `${crypto.randomUUID()}${ext}`;
    cb(null, uniqueKey);
  },
});

const allowedExtensions = new Set([".pdf", ".docx", ".txt", ".md", ".markdown"]);

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: (parseInt(process.env.MAX_FILE_MB || "10", 10)) * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.has(ext)) {
      return cb(
        new Error(
          `Unsupported file type: ${ext}. Only PDF, DOCX, TXT, and Markdown files are supported.`
        )
      );
    }
    cb(null, true);
  },
});
