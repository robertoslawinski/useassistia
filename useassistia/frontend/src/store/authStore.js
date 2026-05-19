import { create } from "zustand";
import { supabase } from "../services/supabase";

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,
  setUser: (user) => set({ user, loading: false }),
  loadSession: async () => {
    const { data } = await supabase.auth.getSession();
    set({ user: data.session?.user || null, loading: false });
  }
}));
