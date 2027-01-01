import { Download, Share, Smartphone } from "lucide-react";
import useInstallStore from "../store/installStore.js";

/** Shows a 1-tap Install button on Android/Chrome or Add-to-Home-Screen guide on iPhone Safari */
export default function InstallAppCard({ compact = false }) {
  const { deferredPrompt, isInstalled, isIos, promptInstall } = useInstallStore();

  if (isInstalled) return null;
  if (!deferredPrompt && !isIos) return null;

  if (deferredPrompt) {
    return (
      <section className={`surface-card flex items-center justify-between gap-3 ${compact ? "p-3.5" : "p-4"}`}>
        <div className="flex min-w-0 items-center gap-3">
          <span className="pebble flex size-10 shrink-0 items-center justify-center bg-river/10 text-river">
            <Smartphone className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold">Install Pebble app</p>
            <p className="truncate text-xs text-muted">Open right from your home screen</p>
          </div>
        </div>
        <button
          type="button"
          onClick={promptInstall}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-river px-4 text-xs font-extrabold text-white shadow-sm transition-all hover:brightness-110 active:scale-95"
        >
          <Download className="size-3.5" aria-hidden="true" /> Install
        </button>
      </section>
    );
  }

  return (
    <section className={`surface-card flex items-center gap-3 ${compact ? "p-3.5" : "p-4"}`}>
      <span className="pebble flex size-10 shrink-0 items-center justify-center bg-river/10 text-river">
        <Share className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-extrabold">Install on iPhone</p>
        <p className="text-xs text-muted">
          In Safari, tap <strong className="font-bold text-ink">Share</strong> then{" "}
          <strong className="font-bold text-ink">Add to Home Screen</strong>.
        </p>
      </div>
    </section>
  );
}
