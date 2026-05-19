import { supabase } from "./supabase";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

const token = async () => {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
};

export const api = async (path, options = {}) => {
  const accessToken = await token();
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    signal: controller.signal,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...options.headers
    }
  }).finally(() => window.clearTimeout(timeout));

  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || "API error");
  return response.json();
};
