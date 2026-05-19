import { createClient } from "@supabase/supabase-js";

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Variavel de ambiente ausente: ${name}`);
  return value;
};

export const supabase = createClient(required("SUPABASE_URL"), required("SUPABASE_ANON_KEY"), {
  auth: { persistSession: false }
});

// Cliente administrativo usado apenas no backend. Nunca expor a service key ao frontend.
export const supabaseAdmin = createClient(required("SUPABASE_URL"), required("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false }
});

export const getSupabaseForToken = (token) =>
  createClient(required("SUPABASE_URL"), required("SUPABASE_ANON_KEY"), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false }
  });
