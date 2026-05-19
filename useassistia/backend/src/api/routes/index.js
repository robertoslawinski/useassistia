import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { plans } from "../../services/stripe.js";
import { supabaseAdmin } from "../../services/supabase.js";

export const apiRouter = Router();

const withTimeout = (promise, ms = 12000) =>
  Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Tempo esgotado ao falar com Supabase")), ms);
    })
  ]);

apiRouter.get("/health", (_req, res) => res.json({ ok: true, app: "UseAssistIA" }));
apiRouter.get("/plans", (_req, res) => res.json({ plans }));

apiRouter.use(requireAuth);

apiRouter.get("/me", async (req, res) => {
  const { data: profile } = await req.supabase.from("profiles").select("*").eq("user_id", req.user.id).maybeSingle();
  res.json({ user: req.user, profile });
});

const profileSchema = z.object({
  name: z.string().min(1),
  company_name: z.string().optional().nullable(),
  profession: z.string().min(1),
  country: z.enum(["BR", "PT", "OTHER"]),
  language: z.enum(["pt-BR", "en"]),
  whatsapp_number: z.string().min(6),
  timezone: z.string().default("America/Sao_Paulo"),
  working_days: z.array(z.string()).default(["mon", "tue", "wed", "thu", "fri"]),
  working_hours_start: z.string().default("09:00"),
  working_hours_end: z.string().default("18:00"),
  automations: z.array(z.enum(["new_message", "out_of_hours", "appointment_reminder", "follow_up"])).default([])
});

apiRouter.post("/onboarding", async (req, res) => {
  const body = profileSchema.parse(req.body);
  const { automations, ...profilePayload } = body;
  // Usa service role no backend para concluir onboarding sem depender de nuances de RLS.
  const { data: profile, error } = await withTimeout(
    supabaseAdmin
      .from("profiles")
      .upsert({ ...profilePayload, user_id: req.user.id, onboarding_completed: true }, { onConflict: "user_id" })
      .select("*")
      .single()
  );
  if (error) return res.status(400).json({ error: error.message });

  for (const trigger of ["new_message", "out_of_hours", "appointment_reminder", "follow_up"]) {
    const { error: automationError } = await withTimeout(
      supabaseAdmin
        .from("automations")
        .upsert({ profile_id: profile.id, trigger, is_active: automations.includes(trigger) }, { onConflict: "profile_id,trigger" })
    );
    if (automationError) return res.status(400).json({ error: automationError.message });
  }

  res.json({ profile });
});

apiRouter.get("/dashboard", async (req, res) => {
  const { data: profile } = await req.supabase.from("profiles").select("*").eq("user_id", req.user.id).single();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const [{ count: messagesReplied }, { data: clients }, { data: appointments }, { data: automations }] = await Promise.all([
    req.supabase.from("messages").select("*", { count: "exact", head: true }).eq("profile_id", profile.id).eq("direction", "outbound"),
    req.supabase.from("clients").select("*").eq("profile_id", profile.id).order("last_contact_at", { ascending: false }).limit(8),
    req.supabase.from("appointments").select("*").eq("profile_id", profile.id).gte("scheduled_at", todayStart.toISOString()).lt("scheduled_at", todayEnd.toISOString()),
    req.supabase.from("messages").select("metadata").eq("profile_id", profile.id).eq("direction", "outbound").contains("metadata", { automation: true })
  ]);

  const agenda = await Promise.all(
    (appointments || []).map(async (appointment) => {
      const { data: client } = await req.supabase.from("clients").select("name").eq("id", appointment.client_id).maybeSingle();
      return { ...appointment, clients: client };
    })
  );

  res.json({
    profile,
    metrics: {
      messagesReplied: messagesReplied || 0,
      activeClients: clients?.filter((client) => !["closed", "lost"].includes(client.status)).length || 0,
      appointmentsToday: appointments?.length || 0,
      responseRate: "92%"
    },
    priorityClients: clients || [],
    hottestClient: clients?.find((client) => client.status === "hot") || null,
    agenda,
    automations: {
      messagesSent: automations?.length || 0,
      remindersSent: automations?.filter((m) => m.metadata?.trigger === "appointment_reminder").length || 0,
      followUpsSent: automations?.filter((m) => m.metadata?.trigger === "follow_up").length || 0
    }
  });
});

apiRouter.get("/clients", async (req, res) => {
  const { data: profile } = await req.supabase.from("profiles").select("id").eq("user_id", req.user.id).single();
  const { data, error } = await req.supabase.from("clients").select("*").eq("profile_id", profile.id).order("updated_at", { ascending: false });
  if (error) return res.status(400).json({ error: error.message });
  res.json({ clients: data });
});

apiRouter.get("/clients/:id", async (req, res) => {
  const { data: client, error } = await req.supabase.from("clients").select("*").eq("id", req.params.id).single();
  if (error) return res.status(404).json({ error: "Cliente nao encontrado" });
  const { data: messages } = await req.supabase.from("messages").select("*").eq("client_id", client.id).order("sent_at", { ascending: true });
  res.json({ client, messages: messages || [] });
});

apiRouter.patch("/clients/:id", async (req, res) => {
  const body = z.object({ status: z.enum(["new", "warm", "hot", "closed", "lost"]).optional(), notes: z.string().optional() }).parse(req.body);
  const { data, error } = await req.supabase.from("clients").update(body).eq("id", req.params.id).select("*").single();
  if (error) return res.status(400).json({ error: error.message });
  res.json({ client: data });
});
