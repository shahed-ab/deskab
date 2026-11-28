import { Request, Response } from "express";
import crypto from "crypto";
import { z } from "zod";
import { User, IUser } from "../models/user.model.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../utils/jwt.js";

const registerSchema = z.object({
  name: z.string().min(1, "Name is required").trim(),
  email: z.string().email("Please enter a valid work email address").toLowerCase().trim(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/^(?=.*[A-Za-z])(?=.*\d)/, "Password must contain at least one letter and one number"),
});

const loginSchema = z.object({
  email: z.string().email("Please enter a valid work email address").toLowerCase().trim(),
  password: z.string().min(1, "Password is required"),
  remember: z.boolean().optional(),
});

const sanitizeUser = (user: IUser) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  avatarUrl: user.avatarUrl,
  jobTitle: user.jobTitle,
  department: user.department,
  timezone: user.timezone,
  preferences: user.preferences,
});

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = registerSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        message: parseResult.error.issues[0]?.message || "Validation failed",
        errors: parseResult.error.flatten().fieldErrors,
      });
      return;
    }

    const { name, email, password } = parseResult.data;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({ message: "An account with this email already exists" });
      return;
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      name,
      email,
      passwordHash,
      tokenVersion: 0,
    });

    const accessToken = generateAccessToken({
      userId: user._id.toString(),
      email: user.email,
    });

    const refreshToken = generateRefreshToken({
      userId: user._id.toString(),
      tokenVersion: user.tokenVersion,
    });

    // Set refresh token cookie (7 days default)
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    res.status(201).json({
      accessToken,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ message: "Internal server error during registration" });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        message: parseResult.error.issues[0]?.message || "Validation failed",
        errors: parseResult.error.flatten().fieldErrors,
      });
      return;
    }

    const { email, password, remember } = parseResult.data;

    const user = await User.findOne({ email });
    if (!user) {
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }

    const accessToken = generateAccessToken({
      userId: user._id.toString(),
      email: user.email,
    });

    const refreshToken = generateRefreshToken(
      {
        userId: user._id.toString(),
        tokenVersion: user.tokenVersion,
      },
      remember
    );

    const maxAge = (remember ? 30 : 7) * 24 * 60 * 60 * 1000;

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge,
      path: "/",
    });

    res.status(200).json({
      accessToken,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error during login" });
  }
};

export const refresh = async (req: Request, res: Response): Promise<void> => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      res.status(401).json({ message: "No refresh token provided" });
      return;
    }

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      res.status(401).json({ message: "Invalid or expired refresh token" });
      return;
    }

    const user = await User.findById(payload.userId);
    if (!user || user.tokenVersion !== payload.tokenVersion) {
      res.status(401).json({ message: "Token revoked or session expired" });
      return;
    }

    // Token rotation: increment token version and issue new tokens
    user.tokenVersion += 1;
    await user.save();

    const newAccessToken = generateAccessToken({
      userId: user._id.toString(),
      email: user.email,
    });

    const newRefreshToken = generateRefreshToken({
      userId: user._id.toString(),
      tokenVersion: user.tokenVersion,
    });

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    res.status(200).json({
      accessToken: newAccessToken,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("Refresh error:", error);
    res.status(500).json({ message: "Internal server error during token refresh" });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      try {
        const payload = verifyRefreshToken(refreshToken);
        await User.findByIdAndUpdate(payload.userId, { $inc: { tokenVersion: 1 } });
      } catch {
        // Silently ignore if token is already expired
      }
    }

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ message: "Internal server error during logout" });
  }
};

export const me = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    res.status(200).json({ user: sanitizeUser(user) });
  } catch (error) {
    console.error("Get me error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const googleAuth = async (req: Request, res: Response): Promise<void> => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    res.status(500).json({ message: "Google OAuth is not configured on this server." });
    return;
  }

  const host = req.get("host") || "localhost:5000";
  const protocol = req.protocol === "https" || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
  const serverUrl = process.env.SERVER_URL || `${protocol}://${host}`;
  const redirectUri = `${serverUrl}/api/auth/google/callback`;

  const scope = encodeURIComponent("openid email profile");
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;

  res.redirect(authUrl);
};

export const googleCallback = async (req: Request, res: Response): Promise<void> => {
  const host = req.get("host") || "localhost:5173";
  const protocol = req.protocol === "https" || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
  const defaultBase = `${protocol}://${host}`;
  const clientUrl = process.env.CLIENT_URL || defaultBase;
  try {
    const { code, error } = req.query;

    if (error || !code) {
      console.error("Google OAuth error or missing code:", error);
      res.redirect(
        `${clientUrl}/auth?error=${encodeURIComponent(String(error || "Google login was cancelled"))}`
      );
      return;
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const serverUrl = process.env.SERVER_URL || defaultBase;
    const redirectUri = `${serverUrl}/api/auth/google/callback`;

    if (!clientId || !clientSecret) {
      res.redirect(`${clientUrl}/auth?error=OAuth_not_configured`);
      return;
    }

    // Exchange code for Google tokens
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: String(code),
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResponse.ok) {
      const errBody = await tokenResponse.text();
      console.error("Google token exchange failed:", errBody);
      res.redirect(`${clientUrl}/auth?error=Token_exchange_failed`);
      return;
    }

    const tokenData = (await tokenResponse.json()) as { access_token: string };

    // Fetch user profile from Google
    const userinfoResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userinfoResponse.ok) {
      res.redirect(`${clientUrl}/auth?error=Failed_to_fetch_google_user`);
      return;
    }

    const googleUser = (await userinfoResponse.json()) as {
      id: string;
      email: string;
      name?: string;
      picture?: string;
    };

    if (!googleUser.email) {
      res.redirect(`${clientUrl}/auth?error=No_email_provided_by_google`);
      return;
    }

    const email = googleUser.email.toLowerCase();

    // Find existing user by googleId or email
    let user = await User.findOne({
      $or: [{ googleId: googleUser.id }, { email }],
    });

    if (user) {
      // Link Google ID and update avatar if missing
      if (!user.googleId) user.googleId = googleUser.id;
      if (!user.avatarUrl && googleUser.picture) user.avatarUrl = googleUser.picture;
      await user.save();
    } else {
      // Create new user account via Google signup
      const randomPassword = crypto.randomBytes(32).toString("hex");
      const passwordHash = await hashPassword(randomPassword);

      user = await User.create({
        name: googleUser.name || email.split("@")[0],
        email,
        googleId: googleUser.id,
        avatarUrl: googleUser.picture,
        passwordHash,
        tokenVersion: 0,
      });
    }

    // Generate JWT access & refresh tokens
    const accessToken = generateAccessToken({
      userId: user._id.toString(),
      email: user.email,
    });

    const refreshToken = generateRefreshToken({
      userId: user._id.toString(),
      tokenVersion: user.tokenVersion,
    });

    // Set refresh token cookie (7 days)
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    // Redirect to client with token
    res.redirect(`${clientUrl}/auth/callback?token=${accessToken}`);
  } catch (error) {
    console.error("Google callback exception:", error);
    res.redirect(`${clientUrl}/auth?error=Internal_OAuth_error`);
  }
};
