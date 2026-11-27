import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  getDashboardSummary,
  getQuestionsOverTime,
} from "../controllers/dashboard.controller.js";

const router = Router();

// All dashboard endpoints require authentication
router.use(authenticate);

router.get("/summary", getDashboardSummary);
router.get("/questions", getQuestionsOverTime);

export default router;
