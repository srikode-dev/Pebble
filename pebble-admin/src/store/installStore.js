import { create } from "zustand";

const checkStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true);

const checkIos = () =>
  typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

const useInstallStore = create((set, get) => ({
  deferredPrompt: null,
  isInstalled: checkStandalone(),
  isIos: checkIos(),

  promptInstall: async () => {
    const promptEvent = get().deferredPrompt;
    if (!promptEvent) return false;
    promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === "accepted") set({ deferredPrompt: null, isInstalled: true });
    return outcome === "accepted";
  },
}));

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    useInstallStore.setState({ deferredPrompt: event });
  });
  window.addEventListener("appinstalled", () => {
    useInstallStore.setState({ deferredPrompt: null, isInstalled: true });
  });
}

export default useInstallStore;
