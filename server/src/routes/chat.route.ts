import { Router } from "express";
import { ChatController } from "../controllers/chat.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

// All chat/conversation routes require authentication
router.use(requireAuth);

// Chat stream
router.post("/chat", ChatController.streamChat);

// Conversations CRUD
router.get("/conversations/stats", ChatController.getConversationStats);
router.get("/conversations", ChatController.getConversations);
router.get("/conversations/:id", ChatController.getConversationById);
router.patch("/conversations/:id", ChatController.updateConversation);
router.delete("/conversations/:id", ChatController.deleteConversation);

// Message feedback
router.post("/messages/:id/feedback", ChatController.updateFeedback);

// Chunk Source Inspector passage
router.get("/chunks/:id", ChatController.getChunkById);

export default router;
