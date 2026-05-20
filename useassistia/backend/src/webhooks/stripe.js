import { Router } from "express";
import Stripe from "stripe";
import { supabaseAdmin } from "../services/supabase.js";
import { logger } from "../utils/logger.js";

export const stripeWebhookRouter = Router();
const stripe = process.env.STRIPE_SECRET_KEY?.startsWith("sk_")
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2026-02-25.clover" })
  : null;

stripeWebhookRouter.post("/webhook/stripe", async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(503).json({ error: "Stripe nao configurado" });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    logger.warn("Assinatura Stripe invalida", { message: error.message });
    return res.status(400).send("Invalid signature");
  }

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const subscription = event.data.object;
    await supabaseAdmin
      .from("subscriptions")
      .update({
        status: subscription.status,
        current_period_end: subscription.current_period_end ? new Date(subscription.current_period_end * 1000).toISOString() : null
      })
      .eq("stripe_subscription_id", subscription.id);
  }

  res.json({ received: true });
});
