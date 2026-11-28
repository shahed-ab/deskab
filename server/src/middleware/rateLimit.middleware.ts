import rateLimit from "express-rate-limit";

// Auth rate limiter: 10 attempts per 15 minutes per IP
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  validate: false,
  message: {
    error: "Too many authentication attempts from this IP. Please try again after 15 minutes.",
    code: "RATE_LIMITED",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// General API limiter: 120 requests per minute
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  validate: false,
  message: {
    error: "Too many requests. Please slow down.",
    code: "RATE_LIMITED",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Chat stream rate limiter: 30 questions per minute per IP / user
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  validate: false,
  message: {
    error: "Chat request limit reached (30 queries per minute). Please wait a moment.",
    code: "CHAT_RATE_LIMITED",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Upload rate limiter: 20 file uploads per hour
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  validate: false,
  message: {
    error: "Upload limit reached (20 files per hour). Please try again later.",
    code: "UPLOAD_RATE_LIMITED",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
