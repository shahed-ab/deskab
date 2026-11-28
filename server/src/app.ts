import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import authRoutes from "./routes/auth.route.js";
import documentRoutes from "./routes/document.route.js";
import chatRoutes from "./routes/chat.route.js";
import dashboardRoutes from "./routes/dashboard.route.js";
import userRoutes from "./routes/user.route.js";
import paymentRoutes from "./routes/payment.route.js";
import {
  apiLimiter,
  authLimiter,
  chatLimiter,
  uploadLimiter,
} from "./middleware/rateLimit.middleware.js";

const app = express();
app.disable("x-powered-by");

// Security headers with Helmet
app.use(
  helmet({
    hidePoweredBy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false, // Allows Vite client in dev and inline assets
  })
);

// Strict CORS configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Stripe webhook requires raw body for signature verification
app.use("/api/payments/webhook", express.raw({ type: "application/json" }));

// Standard body parser for all other routes
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));
app.use(cookieParser());

// Global API rate limiting
app.use("/api", apiLimiter);

// Health check route
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Authentication routes (with brute-force protection rate limiting)
app.use("/api/auth", authLimiter, authRoutes);
app.use("/auth", authLimiter, authRoutes);

// Document & Ingestion routes (with upload limiter)
app.use("/api/documents/upload", uploadLimiter);
app.use("/api/documents", documentRoutes);
app.use("/documents", documentRoutes);

// Chat & Conversation routes (with query rate limiter)
app.use("/api/chat", chatLimiter);
app.use("/chat", chatLimiter);
app.use("/api", chatRoutes);

// Dashboard & Metrics routes
app.use("/api/dashboard", dashboardRoutes);
app.use("/dashboard", dashboardRoutes);

// User & Settings routes
app.use("/api/users", userRoutes);
app.use("/users", userRoutes);

// Stripe Payments & Subscription routes
app.use("/api/payments", paymentRoutes);
app.use("/payments", paymentRoutes);

export default app;
