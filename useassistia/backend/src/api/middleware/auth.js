import { getSupabaseForToken } from "../../services/supabase.js";

export const requireAuth = async (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Nao autenticado" });
  const supabase = getSupabaseForToken(token);
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return res.status(401).json({ error: "Sessao invalida" });
  req.user = data.user;
  req.supabase = supabase;
  next();
};
