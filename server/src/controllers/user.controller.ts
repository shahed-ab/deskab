import { Request, Response } from "express";
import mongoose from "mongoose";
import fs from "fs/promises";
import fsSync from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import { z } from "zod";
import { User, IUser } from "../models/user.model.js";
import { DocumentModel } from "../models/document.model.js";
import { Chunk } from "../models/chunk.model.js";
import { Conversation } from "../models/conversation.model.js";
import { Message } from "../models/message.model.js";
import { hashPassword, comparePassword } from "../utils/password.js";

// Storage setup for avatar uploads
const isVercel = Boolean(process.env.VERCEL);
const uploadDir = isVercel ? "/tmp/uploads" : (process.env.UPLOAD_DIR || "./uploads");
const avatarDir = path.join(uploadDir, "avatars");
try {
  if (!fsSync.existsSync(avatarDir)) {
    fsSync.mkdirSync(avatarDir, { recursive: true });
  }
} catch (err) {
  console.warn("Could not create avatarDir (serverless read-only filesystem):", err);
}

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      if (!fsSync.existsSync(avatarDir)) {
        fsSync.mkdirSync(avatarDir, { recursive: true });
      }
    } catch {
      // ignore in read-only environment
    }
    cb(null, avatarDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueKey = `avatar-${crypto.randomUUID()}${ext}`;
    cb(null, uniqueKey);
  },
});

const allowedAvatarExts = new Set([".jpg", ".jpeg", ".png", ".gif"]);

export const avatarUploadMiddleware = multer({
  storage: avatarStorage,
  limits: {
    fileSize: 1 * 1024 * 1024, // 1 MB limit per PRD
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedAvatarExts.has(ext)) {
      return cb(
        new Error(`Unsupported avatar file type: ${ext}. Only JPG, PNG, and GIF files up to 1MB are supported.`)
      );
    }
    cb(null, true);
  },
});

export const sanitizeUser = (user: IUser) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  avatarUrl: user.avatarUrl,
  jobTitle: user.jobTitle || "CX Lead / Admin",
  department: user.department || "Customer Support",
  timezone: user.timezone || "UTC",
  preferences: user.preferences || {
    showCitations: true,
    answerLength: "balanced",
    saveHistory: true,
  },
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const profileSchema = z.object({
  name: z.string().min(1, "Name is required").trim().optional(),
  jobTitle: z.string().trim().optional(),
  department: z.string().trim().optional(),
  timezone: z.string().trim().optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/^(?=.*[A-Za-z])(?=.*\d)/, "Password must contain at least one letter and one number"),
});

const preferencesSchema = z.object({
  showCitations: z.boolean().optional(),
  answerLength: z.enum(["short", "balanced", "detailed"]).optional(),
  saveHistory: z.boolean().optional(),
});

// GET /api/users/me
export const getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    res.json({ user: sanitizeUser(user) });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to get user profile",
    });
  }
};

// PATCH /api/users/me
export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const parseResult = profileSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        message: parseResult.error.issues[0]?.message || "Validation failed",
        errors: parseResult.error.flatten().fieldErrors,
      });
      return;
    }

    const { name, jobTitle, department, timezone } = parseResult.data;

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    if (name !== undefined) user.name = name;
    if (jobTitle !== undefined) user.jobTitle = jobTitle;
    if (department !== undefined) user.department = department;
    if (timezone !== undefined) user.timezone = timezone;

    await user.save();

    res.json({
      message: "Profile updated successfully",
      user: sanitizeUser(user),
    });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to update profile",
    });
  }
};

// POST /api/users/me/avatar
export const uploadAvatar = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ message: "No avatar image provided" });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      // Remove uploaded file if user not found
      await fs.unlink(file.path).catch(() => {});
      res.status(404).json({ message: "User not found" });
      return;
    }

    // Clean up old avatar if stored locally
    if (user.avatarUrl && user.avatarUrl.startsWith("/api/users/avatar/")) {
      const oldFilename = path.basename(user.avatarUrl);
      const oldFilePath = path.join(avatarDir, oldFilename);
      await fs.unlink(oldFilePath).catch(() => {});
    }

    const avatarUrl = `/api/users/avatar/${file.filename}`;
    user.avatarUrl = avatarUrl;
    await user.save();

    res.json({
      message: "Avatar uploaded successfully",
      avatarUrl,
      user: sanitizeUser(user),
    });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to upload avatar",
    });
  }
};

// GET /api/users/avatar/:filename (Public or authenticated image serving)
export const getAvatarFile = async (req: Request, res: Response): Promise<void> => {
  try {
    const filename = path.basename(req.params.filename);
    const filePath = path.join(avatarDir, filename);

    if (!fsSync.existsSync(filePath)) {
      res.status(404).json({ message: "Avatar image not found" });
      return;
    }

    res.sendFile(path.resolve(filePath));
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to serve avatar",
    });
  }
};

// POST /api/users/me/password
export const changePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const parseResult = passwordSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        message: parseResult.error.issues[0]?.message || "Validation failed",
        errors: parseResult.error.flatten().fieldErrors,
      });
      return;
    }

    const { currentPassword, newPassword } = parseResult.data;

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    const isMatch = await comparePassword(currentPassword, user.passwordHash);
    if (!isMatch) {
      res.status(400).json({ message: "Current password is incorrect" });
      return;
    }

    user.passwordHash = await hashPassword(newPassword);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to change password",
    });
  }
};

// PATCH /api/users/me/preferences
export const updatePreferences = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const parseResult = preferencesSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        message: parseResult.error.issues[0]?.message || "Validation failed",
        errors: parseResult.error.flatten().fieldErrors,
      });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    const currentPrefs = user.preferences || {
      showCitations: true,
      answerLength: "balanced",
      saveHistory: true,
    };

    if (parseResult.data.showCitations !== undefined) {
      currentPrefs.showCitations = parseResult.data.showCitations;
    }
    if (parseResult.data.answerLength !== undefined) {
      currentPrefs.answerLength = parseResult.data.answerLength;
    }
    if (parseResult.data.saveHistory !== undefined) {
      currentPrefs.saveHistory = parseResult.data.saveHistory;
    }

    user.preferences = currentPrefs;
    await user.save();

    res.json({
      message: "Preferences updated successfully",
      preferences: user.preferences,
      user: sanitizeUser(user),
    });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to update preferences",
    });
  }
};

// DELETE /api/users/me/documents
export const deleteAllDocuments = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const userObjId = new mongoose.Types.ObjectId(userId);

    // Find all documents for user
    const documents = await DocumentModel.find({ userId: userObjId });

    // Clean up disk files
    for (const doc of documents) {
      if (doc.storageKey) {
        await fs.unlink(doc.storageKey).catch(() => {});
      }
    }

    // Delete chunks and documents
    await Chunk.deleteMany({ userId: userObjId });
    const deleteResult = await DocumentModel.deleteMany({ userId: userObjId });

    res.json({
      message: "All documents and vector chunks deleted successfully",
      deletedCount: deleteResult.deletedCount,
    });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to delete documents",
    });
  }
};

// DELETE /api/users/me
export const deleteAccount = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const { email } = req.body;
    if (!email) {
      res.status(400).json({ message: "Confirmation email is required" });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    if (user.email.toLowerCase().trim() !== email.toLowerCase().trim()) {
      res.status(400).json({
        message: "Email address does not match your account email",
      });
      return;
    }

    const userObjId = new mongoose.Types.ObjectId(userId);

    // 1. Delete documents & disk files
    const documents = await DocumentModel.find({ userId: userObjId });
    for (const doc of documents) {
      if (doc.storageKey) {
        await fs.unlink(doc.storageKey).catch(() => {});
      }
    }
    await Chunk.deleteMany({ userId: userObjId });
    await DocumentModel.deleteMany({ userId: userObjId });

    // 2. Delete conversations and messages
    await Conversation.deleteMany({ userId: userObjId.toString() });
    await Message.deleteMany({ userId: userObjId.toString() });

    // 3. Delete avatar if custom
    if (user.avatarUrl && user.avatarUrl.startsWith("/api/users/avatar/")) {
      const filename = path.basename(user.avatarUrl);
      const filePath = path.join(avatarDir, filename);
      await fs.unlink(filePath).catch(() => {});
    }

    // 4. Delete user record
    await User.deleteOne({ _id: userObjId });

    // 5. Clear cookie
    res.clearCookie("deskab_refresh_token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    res.json({
      message: "Account and all associated data permanently deleted",
    });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to delete account",
    });
  }
};
