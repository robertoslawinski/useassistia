import Stripe from "stripe";

const hasStripeSecret = () => process.env.STRIPE_SECRET_KEY?.startsWith("sk_");

// Em desenvolvimento, permite iniciar o backend antes de configurar Stripe.
export const stripe = hasStripeSecret()
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2026-02-25.clover"
    })
  : null;

export const plans = {
  free: { name: "Free", price: 0, features: ["Test mode", "Limited usage"] },
  basic: { name: "Basic", price: 19, currency: "eur", features: ["1 WhatsApp number", "100 clients", "Auto-reply", "Reminders"] },
  pro: { name: "Pro", price: 49, currency: "eur", features: ["Unlimited clients", "Follow-ups", "Analytics", "PDF proposal placeholder"] },
  agency: { name: "Agency", price: 149, currency: "eur", features: ["Multi-user placeholder", "White label placeholder"] }
};
