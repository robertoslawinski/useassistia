import { generateAssistantReply } from "../services/anthropic.js";
import { supabaseAdmin } from "../services/supabase.js";
import { sendTextMessage } from "../services/whatsapp.js";
import { logger } from "../utils/logger.js";
import { classifyStatus } from "./classifier.js";
import { outOfHoursMessage } from "./templates.js";

const dayKey = (date) => ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][date.getDay()];

const inWorkingHours = (profile, date = new Date()) => {
  const local = new Intl.DateTimeFormat("en-GB", {
    timeZone: profile.timezone || "America/Sao_Paulo",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(date);
  const hour = local.find((p) => p.type === "hour")?.value || "00";
  const minute = local.find((p) => p.type === "minute")?.value || "00";
  const current = `${hour}:${minute}`;
  const enabledDays = Array.isArray(profile.working_days) ? profile.working_days : ["mon", "tue", "wed", "thu", "fri"];
  return enabledDays.includes(dayKey(date)) && current >= profile.working_hours_start && current <= profile.working_hours_end;
};

const isAutomationActive = async (profileId, trigger) => {
  const { data } = await supabaseAdmin
    .from("automations")
    .select("id,is_active")
    .eq("profile_id", profileId)
    .eq("trigger", trigger)
    .maybeSingle();
  return Boolean(data?.is_active);
};

const recentlyAutomated = async ({ profileId, clientId }) => {
  const since = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const { data, error } = await supabaseAdmin
    .from("messages")
    .select("id")
    .eq("profile_id", profileId)
    .eq("client_id", clientId)
    .eq("direction", "outbound")
    .gte("sent_at", since)
    .contains("metadata", { automation: true })
    .limit(1);
  if (error) logger.warn("Falha ao checar anti-spam", { message: error.message });
  return (data || []).length > 0;
};

export const saveOutboundAutomationMessage = async ({ profile, client, conversation, content, metadata = {} }) => {
  const sent = await sendTextMessage({ to: client.phone, message: content });
  const externalId = sent?.messages?.[0]?.id;
  await supabaseAdmin.from("messages").insert({
    profile_id: profile.id,
    client_id: client.id,
    conversation_id: conversation.id,
    direction: "outbound",
    content,
    message_type: "text",
    external_message_id: externalId,
    metadata: { automation: true, ...metadata },
    sent_at: new Date().toISOString()
  });
};

export const handleInboundMessage = async ({ profile, client, conversation, message }) => {
  const status = await classifyStatus({ message: message.content, profile });
  if (status !== client.status) {
    await supabaseAdmin.from("clients").update({ status, last_contact_at: new Date().toISOString() }).eq("id", client.id);
  }

  const outOfHoursActive = await isAutomationActive(profile.id, "out_of_hours");
  if (!outOfHoursActive || inWorkingHours(profile) || (await recentlyAutomated({ profileId: profile.id, clientId: client.id }))) {
    return { replied: false, status };
  }

  const { data: history } = await supabaseAdmin
    .from("messages")
    .select("direction,content,sent_at")
    .eq("conversation_id", conversation.id)
    .order("sent_at", { ascending: false })
    .limit(8);

  const aiReply = process.env.ANTHROPIC_API_KEY
    ? await generateAssistantReply({
        profile,
        client,
        conversationHistory: (history || []).reverse(),
        incomingMessage: message.content
      })
    : outOfHoursMessage({ profile });

  await saveOutboundAutomationMessage({
    profile,
    client,
    conversation,
    content: aiReply,
    metadata: { trigger: "out_of_hours" }
  });

  return { replied: true, status };
};
