import { AppError } from "../utils/errors.js";
import { logger } from "../utils/logger.js";

const graphVersion = () => process.env.WHATSAPP_GRAPH_API_VERSION || "v20.0";
const phoneId = () => process.env.WHATSAPP_PHONE_ID;
const token = () => process.env.WHATSAPP_TOKEN;

const endpoint = () => `https://graph.facebook.com/${graphVersion()}/${phoneId()}/messages`;

const postToWhatsApp = async (body) => {
  if (!phoneId() || !token()) {
    throw new AppError("WhatsApp nao configurado", 500);
  }

  const response = await fetch(endpoint(), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    logger.error("Erro ao enviar mensagem WhatsApp", {
      status: response.status,
      error: data?.error?.message
    });
    throw new AppError("Falha ao enviar WhatsApp", response.status, { provider: "meta" });
  }

  return data;
};

export const sendTextMessage = async ({ to, message }) => {
  return postToWhatsApp({
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "text",
    text: { preview_url: false, body: message }
  });
};

export const sendTemplateMessage = async ({ to, templateName, languageCode = "pt_BR", components = [] }) => {
  return postToWhatsApp({
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name: templateName,
      language: { code: languageCode },
      components
    }
  });
};
