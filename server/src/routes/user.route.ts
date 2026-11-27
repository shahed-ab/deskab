import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  getProfile,
  updateProfile,
  uploadAvatar,
  avatarUploadMiddleware,
  getAvatarFile,
  changePassword,
  updatePreferences,
  deleteAllDocuments,
  deleteAccount,
} from "../controllers/user.controller.js";

const router = Router();

// Avatar serving (public)
router.get("/avatar/:filename", getAvatarFile);

// Authenticated user settings routes
router.use(requireAuth);

router.get("/me", getProfile);
router.patch("/me", updateProfile);
router.post("/me/avatar", avatarUploadMiddleware.single("avatar"), uploadAvatar);
router.post("/me/password", changePassword);
router.patch("/me/preferences", updatePreferences);
router.delete("/me/documents", deleteAllDocuments);
router.delete("/me", deleteAccount);

export default router;
