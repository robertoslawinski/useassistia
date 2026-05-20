import { Router } from "express";
import { z } from "zod";
import { handleInboundMessage } from "../automations/engine.js";
import { supabaseAdmin } from "../services/supabase.js";
import { logger } from "../utils/logger.js";

export const whatsappWebhookRouter = Router();

const textMessageSchema = z.object({
  id: z.string(),
  from: z.string(),
  timestamp: z.string().optional(),
  type: z.string(),
  text: z.object({ body: z.string() }).optional(),
  audio: z.unknown().optional(),
  location: z.unknown().optional(),
  image: z.unknown().optional()
});

const payloadSchema = z.object({
  object: z.string().optional(),
  entry: z.array(
    z.object({
      changes: z.array(
        z.object({
          value: z.object({
            metadata: z.object({
              display_phone_number: z.string().optional(),
              phone_number_id: z.string().optional()
            }).optional(),
            contacts: z.array(z.object({ wa_id: z.string(), profile: z.object({ name: z.string().optional() }).optional() })).optional(),
            messages: z.array(textMessageSchema).optional()
          })
        })
      )
    })
  )
});

whatsappWebhookRouter.get("/webhook/whatsapp", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

whatsappWebhookRouter.post("/webhook/whatsapp", (req, res) => {
  const parsed = payloadSchema.safeParse(req.body);
  if (!parsed.success) {
    logger.warn("Payload WhatsApp invalido", { issues: parsed.error.issues });
    return res.sendStatus(200);
  }

  res.sendStatus(200);

  // Processa em background para responder rapido a Meta.
  setImmediate(() => processPayload(parsed.data).catch((error) => logger.error("Erro webhook WhatsApp", { message: error.message })));
});

const processPayload = async (payload) => {
  for (const entry of payload.entry) {
    for (const change of entry.changes) {
      const value = change.value;
      for (const incoming of value.messages || []) {
        const contact = value.contacts?.find((item) => item.wa_id === incoming.from);
        await processMessage({ incoming, contact, displayPhone: value.metadata?.display_phone_number });
      }
    }
  }
};

const normalizePhone = (phone = "") => String(phone || "").replace(/\D/g, "");

const resolveProfile = async (displayPhone) => {
  if (process.env.DEFAULT_PROFILE_ID) {
    const { data } = await supabaseAdmin.from("profiles").select("*").eq("id", process.env.DEFAULT_PROFILE_ID).maybeSingle();
    if (data) return data;
  }

  const normalizedDisplayPhone = normalizePhone(displayPhone);
  const { data, error } = await supabaseAdmin.from("profiles").select("*").eq("onboarding_completed", true);
  if (error) throw error;

  if (!normalizedDisplayPhone) return data?.[0] || null;

  // Normaliza em JS para aceitar números salvos com espaços, +, parênteses ou hífens.
  return (data || []).find((profile) => normalizePhone(profile.whatsapp_number) === normalizedDisplayPhone) || data?.[0] || null;
};

const messageContent = (incoming) => {
  if (incoming.type === "text") return { content: incoming.text?.body || "", type: "text" };
  if (incoming.type === "audio") return { content: "[audio recebido]", type: "audio" };
  if (incoming.type === "location") return { content: "[localizacao recebida]", type: "location" };
  if (incoming.type === "image") return { content: "[imagem recebida]", type: "image" };
  return { content: "[mensagem recebida]", type: "unknown" };
};

const processMessage = async ({ incoming, contact, displayPhone }) => {
  const profile = await resolveProfile(displayPhone);
  if (!profile) {
    logger.warn("Nenhum perfil encontrado para webhook WhatsApp", { displayPhone });
    return;
  }

  const phone = incoming.from;
  const name = contact?.profile?.name || "Lead WhatsApp";
  const { content, type } = messageContent(incoming);
  if (!content.trim()) return;

  const { data: client, error: clientError } = await supabaseAdmin
    .from("clients")
    .upsert(
      {
        profile_id: profile.id,
        phone,
        name,
        source: "whatsapp",
        last_contact_at: new Date().toISOString()
      },
      { onConflict: "profile_id,phone" }
    )
    .select("*")
    .single();
  if (clientError) throw clientError;

  const { data: conversation, error: conversationError } = await supabaseAdmin
    .from("conversations")
    .upsert(
      {
        profile_id: profile.id,
        client_id: client.id,
        channel: "whatsapp",
        external_conversation_id: phone
      },
      { onConflict: "profile_id,client_id,channel" }
    )
    .select("*")
    .single();
  if (conversationError) throw conversationError;

  const sentAt = incoming.timestamp ? new Date(Number(incoming.timestamp) * 1000).toISOString() : new Date().toISOString();
  const { data: message, error: messageError } = await supabaseAdmin
    .from("messages")
    .insert({
      profile_id: profile.id,
      client_id: client.id,
      conversation_id: conversation.id,
      direction: "inbound",
      content,
      message_type: type,
      external_message_id: incoming.id,
      metadata: { raw_type: incoming.type },
      sent_at: sentAt
    })
    .select("*")
    .single();
  if (messageError) throw messageError;

  await handleInboundMessage({ profile, client, conversation, message });
};
