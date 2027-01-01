import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";
import useAuthStore from "./authStore.js";

const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replaceAll("-", "+").replaceAll("_", "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
};

const syncReminderFlag = (reminderEnabled) => {
  const user = useAuthStore.getState().user;
  if (!user) return;
  const updated = { ...user, reminderEnabled };
  localStorage.setItem("pebble_user", JSON.stringify(updated));
  useAuthStore.setState({ user: updated });
};

export const isPushSupported = () =>
  typeof window !== "undefined" &&
  "Notification" in window &&
  "serviceWorker" in navigator &&
  "PushManager" in window;

const useReminderStore = create((set) => ({
  saving: false,
  testing: false,

  enableReminder: async () => {
    if (!isPushSupported()) return { success: false, message: "Push notifications are not supported here" };
    set({ saving: true });
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        return { success: false, message: "Allow notifications in browser settings to enable reminders" };
      }

      const { data: keyData } = await axiosInstance.get("/security/key");
      if (!keyData.vapidPublicKey) {
        return { success: false, message: "Server reminder keys are not set up yet" };
      }

      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyData.vapidPublicKey),
        }));

      const json = subscription.toJSON();
      await axiosInstance.post("/notifications/subscribe", { endpoint: json.endpoint, keys: json.keys });
      syncReminderFlag(true);
      return { success: true };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    } finally {
      set({ saving: false });
    }
  },

  disableReminder: async () => {
    set({ saving: true });
    try {
      let endpoint;
      if (isPushSupported()) {
        const registration = await navigator.serviceWorker.getRegistration();
        const existing = await registration?.pushManager.getSubscription();
        if (existing) {
          endpoint = existing.endpoint;
          await existing.unsubscribe();
        }
      }
      await axiosInstance.delete("/notifications/subscribe", { data: endpoint ? { endpoint } : {} });
      syncReminderFlag(false);
      return { success: true };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    } finally {
      set({ saving: false });
    }
  },

  sendTestReminder: async () => {
    set({ testing: true });
    try {
      await axiosInstance.post("/notifications/test");
      return { success: true };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    } finally {
      set({ testing: false });
    }
  },
}));

export default useReminderStore;
