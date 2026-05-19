import { create } from "zustand";
import { api } from "../services/api";

export const useProfileStore = create((set) => ({
  profile: null,
  setProfile: (profile) => set({ profile }),
  loadProfile: async () => {
    const data = await api("/me");
    set({ profile: data.profile });
  }
}));
