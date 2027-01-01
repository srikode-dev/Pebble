import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

const saveSession = ({ token, user }) => {
  localStorage.setItem("pebble_token", token);
  localStorage.setItem("pebble_user", JSON.stringify(user));
};

let refreshInFlight = null;

const useAuthStore = create((set) => ({
  user: JSON.parse(localStorage.getItem("pebble_user")),
  loading: false,

  login: async (email, password) => {
    set({ loading: true });
    try {
      const { data } = await axiosInstance.post("/auth/login", { email, password });
      saveSession(data);
      set({ user: data.user, loading: false });
      return { success: true };
    } catch (error) {
      set({ loading: false });
      return { success: false, message: errorMessage(error) };
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    try {
      const { data } = await axiosInstance.post("/auth/change-password", { currentPassword, newPassword });
      saveSession(data); // the old token stopped working, so keep the new one
      set({ user: data.user });
      return { success: true };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },

  /** Gets the latest user, for example after the first account became the default */
  refreshUser: () => {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = axiosInstance
      .get("/auth/me")
      .then(({ data }) => {
        localStorage.setItem("pebble_user", JSON.stringify(data.user));
        set({ user: data.user });
      })
      .finally(() => {
        refreshInFlight = null;
      });
    return refreshInFlight;
  },

  updateProfile: async (changes) => {
    try {
      const { data } = await axiosInstance.patch("/auth/me", changes);
      localStorage.setItem("pebble_user", JSON.stringify(data.user));
      set({ user: data.user });
      return { success: true };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },

  setDefaultAccount: (defaultAccountId) => useAuthStore.getState().updateProfile({ defaultAccountId }),

  logout: () => {
    localStorage.removeItem("pebble_token");
    localStorage.removeItem("pebble_user");
    window.location.href = "/login"; // a full reload also clears the money data from memory
  },
}));

export default useAuthStore;
