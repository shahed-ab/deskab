import { Request, Response } from "express";
import Stripe from "stripe";
import { User } from "../models/user.model.js";

const getStripe = (): Stripe | null => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) return null;
  return new Stripe(secretKey);
};

export const createCheckoutSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const stripe = getStripe();
    if (!stripe) {
      res.status(500).json({ error: "Stripe is not configured on this server." });
      return;
    }

    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const { plan = "pro", billingCycle = "monthly" } = req.body;
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

    const amountInCents = billingCycle === "yearly" ? 29000 : 2900; // $29/mo or $290/yr

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "subscription",
      customer_email: user.email,
      client_reference_id: user._id.toString(),
      metadata: {
        userId: user._id.toString(),
        plan,
        billingCycle,
      },
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `DeskAB ${plan.toUpperCase()} Plan`,
              description: "Page-level AI Document Intelligence, 10 GB Storage & Priority RAG Retrieval",
            },
            unit_amount: amountInCents,
            recurring: {
              interval: billingCycle === "yearly" ? "year" : "month",
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${clientUrl}/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/dashboard?payment=canceled`,
    });

    res.status(200).json({ url: session.url });
  } catch (error) {
    console.error("Stripe createCheckoutSession error:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
};

export const handleWebhook = async (req: Request, res: Response): Promise<void> => {
  const stripe = getStripe();
  if (!stripe) {
    res.status(500).json({ error: "Stripe not configured" });
    return;
  }

  const sig = req.headers["stripe-signature"] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;

  try {
    if (webhookSecret && sig) {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } else {
      event = req.body as Stripe.Event;
    }
  } catch (err: unknown) {
    console.error("Webhook signature verification failed:", err);
    res.status(400).send(`Webhook Error: ${err instanceof Error ? err.message : "Unknown error"}`);
    return;
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId || session.client_reference_id;
        const plan = (session.metadata?.plan as "free" | "pro" | "enterprise") || "pro";

        if (userId) {
          await User.findByIdAndUpdate(userId, {
            plan,
            stripeCustomerId: session.customer as string,
            stripeSubscriptionId: session.subscription as string,
            subscriptionStatus: "active",
          });
          console.log(`[Stripe] User ${userId} upgraded to ${plan}`);
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const statusMap: Record<string, "active" | "canceled" | "past_due" | "incomplete" | "trialing" | "none"> = {
          active: "active",
          canceled: "canceled",
          past_due: "past_due",
          incomplete: "incomplete",
          trialing: "trialing",
        };

        const status = statusMap[subscription.status] || "active";
        await User.findOneAndUpdate(
          { stripeCustomerId: customerId },
          {
            subscriptionStatus: status,
            currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
          }
        );
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        await User.findOneAndUpdate(
          { stripeCustomerId: customerId },
          {
            plan: "free",
            subscriptionStatus: "canceled",
          }
        );
        console.log(`[Stripe] Subscription deleted for customer ${customerId}`);
        break;
      }

      default:
        break;
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error("Error processing Stripe webhook:", error);
    res.status(500).json({ error: "Failed to process webhook" });
  }
};

export const createCustomerPortalSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const stripe = getStripe();
    if (!stripe) {
      res.status(500).json({ error: "Stripe is not configured" });
      return;
    }

    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const user = await User.findById(userId);
    if (!user || !user.stripeCustomerId) {
      res.status(400).json({ error: "No active Stripe customer found for this account" });
      return;
    }

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${clientUrl}/settings`,
    });

    res.status(200).json({ url: session.url });
  } catch (error) {
    console.error("Create customer portal error:", error);
    res.status(500).json({ error: "Failed to create portal session" });
  }
};

export const getSubscriptionStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.status(200).json({
      plan: user.plan || "free",
      status: user.subscriptionStatus || "none",
      currentPeriodEnd: user.currentPeriodEnd,
    });
  } catch (error) {
    console.error("Get subscription status error:", error);
    res.status(500).json({ error: "Failed to fetch subscription status" });
  }
};
