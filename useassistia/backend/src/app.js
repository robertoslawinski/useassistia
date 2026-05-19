import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { apiRouter } from "./api/routes/index.js";
import { whatsappWebhookRouter } from "./webhooks/whatsapp.js";
import { stripeWebhookRouter } from "./webhooks/stripe.js";
import { logger } from "./utils/logger.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:5173"], credentials: true }));
app.use(morgan("tiny"));

app.use("/webhook/stripe", express.raw({ type: "application/json" }));
app.use(stripeWebhookRouter);

app.use(express.json({ limit: "1mb" }));
app.use(whatsappWebhookRouter);
app.use("/api", apiRouter);

app.use((error, _req, res, _next) => {
  logger.error("Erro HTTP", { message: error.message, details: error.details });
  res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : "Erro interno" });
});
