import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { uploadMiddleware } from "../middleware/upload.middleware.js";
import {
  uploadDocuments,
  getDocuments,
  getDocumentStats,
  getDocument,
  streamDocumentFile,
  retryDocument,
  deleteDocument,
} from "../controllers/document.controller.js";

const router = Router();

// All routes require authentication
router.use(requireAuth);

router.post("/", uploadMiddleware.array("files", 10), uploadDocuments);
router.get("/", getDocuments);
router.get("/stats", getDocumentStats);
router.get("/:id", getDocument);
router.get("/:id/file", streamDocumentFile);
router.post("/:id/retry", retryDocument);
router.delete("/:id", deleteDocument);

export default router;
