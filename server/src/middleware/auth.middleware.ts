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
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (
      authHeader &&
      authHeader.startsWith("Bearer ") &&
      authHeader !== "Bearer dev-mock-access-token"
    ) {
      try {
        const token = authHeader.split(" ")[1];
        const payload = verifyAccessToken(token) as { userId: string; email: string };

        const user = await User.findById(payload.userId);
        if (user) {
          req.userId = user._id.toString();
          req.user = {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            role: user.jobTitle,
          };
          next();
          return;
        }
      } catch {
        // Fall through to dev user while sign in is disabled
      }
    }

    // Default dev user when sign in / sign up is disabled
    req.userId = DEFAULT_DEV_USER.id;
    req.user = DEFAULT_DEV_USER;
    next();
  } catch {
    req.userId = DEFAULT_DEV_USER.id;
    req.user = DEFAULT_DEV_USER;
    next();
  }
};

export const authenticate = requireAuth;
