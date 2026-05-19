import cron from "node-cron";
import { supabaseAdmin } from "../services/supabase.js";
import { logger } from "../utils/logger.js";
import { saveOutboundAutomationMessage } from "./engine.js";
import { followUpMessage, reminderMessage } from "./templates.js";

const active = async (profileId, trigger) => {
  const { data } = await supabaseAdmin.from("automations").select("is_active").eq("profile_id", profileId).eq("trigger", trigger).maybeSingle();
  return Boolean(data?.is_active);
};

const getConversation = async (profileId, clientId) => {
  const { data } = await supabaseAdmin.from("conversations").select("*").eq("profile_id", profileId).eq("client_id", clientId).eq("channel", "whatsapp").maybeSingle();
  return data;
};

const sendReminder = async ({ appointment, minutes, field }) => {
  const { data: profile } = await supabaseAdmin.from("profiles").select("*").eq("id", appointment.profile_id).single();
  const { data: client } = await supabaseAdmin.from("clients").select("*").eq("id", appointment.client_id).single();
  if (!profile || !client || !(await active(profile.id, "appointment_reminder"))) return;
  const conversation = await getConversation(profile.id, client.id);
  if (!conversation) return;

  await saveOutboundAutomationMessage({
    profile,
    client,
    conversation,
    content: reminderMessage({ profile, appointment, minutes }),
    metadata: { trigger: "appointment_reminder", appointment_id: appointment.id, minutes }
  });
  await supabaseAdmin.from("appointments").update({ [field]: true }).eq("id", appointment.id);
};

const runAppointmentReminders = async () => {
  const now = Date.now();
  const windows = [
    { minutes: 1440, field: "reminder_24h_sent", from: now + 23.75 * 60 * 60 * 1000, to: now + 24.25 * 60 * 60 * 1000 },
    { minutes: 60, field: "reminder_1h_sent", from: now + 45 * 60 * 1000, to: now + 75 * 60 * 1000 }
  ];

  for (const window of windows) {
    const { data, error } = await supabaseAdmin
      .from("appointments")
      .select("*")
      .eq("status", "confirmed")
      .eq(window.field, false)
      .gte("scheduled_at", new Date(window.from).toISOString())
      .lte("scheduled_at", new Date(window.to).toISOString());
    if (error) throw error;
    for (const appointment of data || []) await sendReminder({ appointment, minutes: window.minutes, field: window.field });
  }
};

const runFollowUps = async () => {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: clients, error } = await supabaseAdmin
    .from("clients")
    .select("*, profiles(*)")
    .in("status", ["new", "warm", "hot"])
    .lte("last_contact_at", cutoff)
    .limit(100);
  if (error) throw error;

  for (const client of clients || []) {
    const profile = client.profiles;
    if (!profile || !(await active(profile.id, "follow_up"))) continue;
    const conversation = await getConversation(profile.id, client.id);
    if (!conversation) continue;

    const { data: recent } = await supabaseAdmin
      .from("messages")
      .select("id")
      .eq("profile_id", profile.id)
      .eq("client_id", client.id)
      .eq("direction", "outbound")
      .contains("metadata", { trigger: "follow_up" })
      .gte("sent_at", cutoff)
      .limit(1);
    if (recent?.length) continue;

    await saveOutboundAutomationMessage({
      profile,
      client,
      conversation,
      content: followUpMessage({ profile }),
      metadata: { trigger: "follow_up" }
    });
  }
};

export const runSchedulerTick = async () => {
  await runAppointmentReminders();
  await runFollowUps();
};

export const startScheduler = () => {
  cron.schedule("*/15 * * * *", () => {
    runSchedulerTick().catch((error) => logger.error("Erro no scheduler", { message: error.message }));
  });
  logger.info("Scheduler iniciado");
};
