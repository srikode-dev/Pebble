import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import Button from "./ui/Button.jsx";
import QrCode from "./ui/QrCode.jsx";

/** Shown once after adding a friend or resetting a password. The password can't be looked up later. */
export default function ShareLogin({ login, onDone }) {
  const { name, email, temporaryPassword } = login;
  const inviteUrl = `${window.location.origin}/login?email=${encodeURIComponent(email)}`;
  const message = `Pebble: ${inviteUrl}\nEmail: ${email}\nTemporary password: ${temporaryPassword}\nYou choose your own password when you log in.`;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Copied");
    } catch {
      toast.error("Copying is not allowed here. Please select the text instead.");
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: "Join me on Pebble", text: message });
    } catch (error) {
      if (error?.name !== "AbortError") copy();
    }
  };

  return (
    <section role="status" className="flex flex-col gap-3 rounded-[28px] border border-ink/[0.06] bg-moss p-4.5 shadow-sm sm:p-5">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight">Invite {name}</h2>
        <p className="text-[13px] text-ink/75">Let them scan the QR to open login, then share their temporary password.</p>
      </div>

      <div className="flex flex-col items-center gap-2 rounded-2xl bg-white/85 p-3.5">
        <QrCode value={inviteUrl} label={`QR code to log into Pebble as ${email}`} className="size-36 sm:size-40" />
        <p className="text-center text-xs font-semibold text-muted">Opens Pebble with {email} filled in</p>
      </div>

      <p className="rounded-2xl bg-white p-3.5 text-sm break-words whitespace-pre-line select-all shadow-[0_1px_2px_rgba(30,38,36,0.04)]">
        {message}
      </p>
      <p className="text-xs font-medium text-ink/80">Send or copy it now. The temporary password can't be shown again.</p>

      <div className={`grid gap-2 ${canShare ? "grid-cols-2" : ""}`}>
        {canShare && (
          <Button type="button" onClick={share}>
            <span className="inline-flex items-center gap-2">
              <Share2 className="size-4" aria-hidden="true" /> Share
            </span>
          </Button>
        )}
        <Button type="button" look={canShare ? "quiet" : "main"} onClick={copy}>
          <span className="inline-flex items-center gap-2">
            <Copy className="size-4" aria-hidden="true" /> Copy
          </span>
        </Button>
      </div>
      <button type="button" onClick={onDone} className="h-10 rounded-full text-sm font-bold text-ink/80 hover:text-ink">
        Done
      </button>
    </section>
  );
}
