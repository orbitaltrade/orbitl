import Stripe from "stripe";
import type { Express, Request, Response } from "express";
import { db } from "./db";
import { users } from "@shared/models/auth";
import { eq } from "drizzle-orm";
import { isAuthenticated } from "./replit_integrations/auth";

if (!process.env.STRIPE_SECRET_KEY) {
  console.log("[Stripe] No STRIPE_SECRET_KEY found - payment features disabled");
}

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

const PRICE_AMOUNT = 999;
const PRICE_CURRENCY = "usd";
const PRODUCT_NAME = "ASCEND Pro";
const PRODUCT_DESCRIPTION = "Unlimited access to all stocks, AI analysis, and mission packs";

async function getOrCreateStripeCustomer(userId: string, email: string): Promise<string> {
  if (!stripe) throw new Error("Stripe not configured");

  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (user?.stripeCustomerId) return user.stripeCustomerId;

  const customer = await stripe.customers.create({
    email,
    metadata: { userId },
  });

  await db.update(users).set({ stripeCustomerId: customer.id }).where(eq(users.id, userId));
  return customer.id;
}

export function registerStripeRoutes(app: Express): void {
  app.get("/api/subscription/status", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));

      if (!user) {
        return res.json({ status: "free", isPro: false });
      }

      const isPro = user.subscriptionStatus === "active" ||
        (user.subscriptionStatus === "canceled" && user.subscriptionEndsAt && new Date(user.subscriptionEndsAt) > new Date());

      res.json({
        status: user.subscriptionStatus || "free",
        isPro,
        subscriptionEndsAt: user.subscriptionEndsAt,
      });
    } catch (error) {
      console.error("[Stripe] Error fetching subscription status:", error);
      res.status(500).json({ error: "Failed to get subscription status" });
    }
  });

  app.post("/api/subscription/create-checkout", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!stripe) {
        return res.status(500).json({ error: "Stripe not configured" });
      }

      const userId = req.user.claims.sub;
      const claims = req.user.claims;
      const email = claims.email || `${userId}@user.replit.app`;

      const customerId = await getOrCreateStripeCustomer(userId, email);

      const domain = req.headers.origin || `https://${req.headers.host}`;

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: PRICE_CURRENCY,
              product_data: {
                name: PRODUCT_NAME,
                description: PRODUCT_DESCRIPTION,
              },
              recurring: { interval: "month" },
              unit_amount: PRICE_AMOUNT,
            },
            quantity: 1,
          },
        ],
        mode: "subscription",
        success_url: `${domain}?payment=success`,
        cancel_url: `${domain}?payment=canceled`,
        metadata: { userId },
      });

      res.json({ url: session.url });
    } catch (error) {
      console.error("[Stripe] Checkout error:", error);
      res.status(500).json({ error: "Failed to create checkout session" });
    }
  });

  app.post("/api/subscription/create-portal", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!stripe) {
        return res.status(500).json({ error: "Stripe not configured" });
      }

      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));

      if (!user?.stripeCustomerId) {
        return res.status(400).json({ error: "No subscription found" });
      }

      const domain = req.headers.origin || `https://${req.headers.host}`;
      const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: domain,
      });

      res.json({ url: session.url });
    } catch (error) {
      console.error("[Stripe] Portal error:", error);
      res.status(500).json({ error: "Failed to create portal session" });
    }
  });

  app.post("/api/stripe/webhook", async (req: Request, res: Response) => {
    if (!stripe) {
      return res.status(400).json({ error: "Stripe not configured" });
    }

    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event: Stripe.Event;

    try {
      if (webhookSecret && sig) {
        event = stripe.webhooks.constructEvent(req.rawBody as Buffer, sig, webhookSecret);
      } else {
        event = req.body as Stripe.Event;
      }
    } catch (err: any) {
      console.error("[Stripe] Webhook signature verification failed:", err.message);
      return res.status(400).json({ error: "Webhook signature verification failed" });
    }

    try {
      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object as Stripe.Checkout.Session;
          const userId = session.metadata?.userId;
          if (userId && session.subscription) {
            await db.update(users).set({
              stripeSubscriptionId: session.subscription as string,
              subscriptionStatus: "active",
            }).where(eq(users.id, userId));
            console.log(`[Stripe] Subscription activated for user ${userId}`);
          }
          break;
        }

        case "customer.subscription.updated": {
          const subscription = event.data.object as Stripe.Subscription;
          const customerId = subscription.customer as string;
          const [user] = await db.select().from(users).where(eq(users.stripeCustomerId, customerId));
          if (user) {
            await db.update(users).set({
              subscriptionStatus: subscription.status === "active" ? "active" : subscription.status,
              subscriptionEndsAt: subscription.cancel_at ? new Date(subscription.cancel_at * 1000) : null,
            }).where(eq(users.id, user.id));
            console.log(`[Stripe] Subscription updated for user ${user.id}: ${subscription.status}`);
          }
          break;
        }

        case "customer.subscription.deleted": {
          const subscription = event.data.object as Stripe.Subscription;
          const customerId = subscription.customer as string;
          const [user] = await db.select().from(users).where(eq(users.stripeCustomerId, customerId));
          if (user) {
            await db.update(users).set({
              subscriptionStatus: "canceled",
              subscriptionEndsAt: new Date(),
            }).where(eq(users.id, user.id));
            console.log(`[Stripe] Subscription canceled for user ${user.id}`);
          }
          break;
        }

        case "invoice.payment_failed": {
          const invoice = event.data.object as Stripe.Invoice;
          const customerId = invoice.customer as string;
          const [user] = await db.select().from(users).where(eq(users.stripeCustomerId, customerId));
          if (user) {
            await db.update(users).set({
              subscriptionStatus: "past_due",
            }).where(eq(users.id, user.id));
            console.log(`[Stripe] Payment failed for user ${user.id}`);
          }
          break;
        }
      }

      res.json({ received: true });
    } catch (error) {
      console.error("[Stripe] Webhook processing error:", error);
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });
}
