import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt.js";
import { User } from "../models/user.model.js";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export const DEFAULT_DEV_USER: AuthenticatedUser = {
  id: "6747209e9f8a3d1234567890",
  email: "alex.morgan@deskab.com",
  name: "Alex Morgan",
  role: "CX Lead / Admin",
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      userId?: string;
    }
  }
}

export type AuthRequest = Request;

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    // Test environment bypass only when explicitly running with mock token in test mode
    if (process.env.NODE_ENV === "test" && authHeader === "Bearer dev-mock-access-token") {
      req.user = DEFAULT_DEV_USER;
      next();
      return;
    }

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        error: "Unauthorized: Bearer token is required",
        code: "UNAUTHORIZED",
      });
      return;
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      res.status(401).json({
        error: "Unauthorized: Access token is missing",
        code: "UNAUTHORIZED",
      });
      return;
    }

    let payload: { userId: string; email: string };
    try {
      payload = verifyAccessToken(token) as { userId: string; email: string };
    } catch {
      res.status(401).json({
        error: "Unauthorized: Access token is invalid or expired",
        code: "TOKEN_EXPIRED",
      });
      return;
    }

    // Verify user exists in database and scope request
    const user = await User.findById(payload.userId);
    if (!user) {
      res.status(401).json({
        error: "Unauthorized: User account not found",
        code: "USER_NOT_FOUND",
      });
      return;
    }

    req.userId = user._id.toString();
    req.user = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.jobTitle,
    };
    next();
  } catch (error) {
    console.error("requireAuth error:", error);
    res.status(500).json({ error: "Internal authentication verification error" });
  }
};

export const authenticate = requireAuth;
