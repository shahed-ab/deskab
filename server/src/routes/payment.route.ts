import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  createCheckoutSession,
  handleWebhook,
  createCustomerPortalSession,
  getSubscriptionStatus,
} from "../controllers/payment.controller.js";

const router = Router();

// Public webhook route (Stripe signature checked inside)
router.post("/webhook", handleWebhook);

// Protected routes (require valid JWT)
router.post("/create-checkout-session", requireAuth, createCheckoutSession);
router.post("/customer-portal", requireAuth, createCustomerPortalSession);
router.get("/status", requireAuth, getSubscriptionStatus);

export default router;
