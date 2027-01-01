import { Copy, KeyRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import Button from "./ui/Button.jsx";
import Field from "./ui/Field.jsx";

/**
 * Password recovery panel used on Login and Change Password.
 * Pebble has no email server: friends get a temporary password from the owner,
 * and the owner resets theirs via the CLI script.
 */
export default function ForgotPasswordPanel({ initialRole = "friend", initialEmail = "", onClose }) {
  const [role, setRole] = useState(initialRole);
  const [email, setEmail] = useState(initialEmail);

  const requestText = `Hi! I forgot my Pebble password${email.trim() ? ` for ${email.trim()}` : ""}. Could you reset it from Settings -> Friends and send me a temporary password?`;
  const ownerCommand = "pnpm --dir pebble-api reset-owner-password";

  const copyText = async (text, done) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(done);
    } catch {
      toast.error("Couldn't copy automatically. Please copy the text manually.");
    }
  };

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-center gap-2.5">
        <span className="pebble flex size-10 shrink-0 items-center justify-center bg-river/10 text-river">
          <KeyRound className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-lg leading-tight font-extrabold tracking-tight">Forgot password</h2>
          <p className="text-[13px] text-muted">Choose who is logging in</p>
        </div>
      </div>

      <div className="grid grid-cols-2 rounded-full bg-mist p-1">
        {[
          ["friend", "Invited friend"],
          ["owner", "I'm the owner"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={role === key}
            onClick={() => setRole(key)}
            className={`h-10 rounded-full text-sm font-bold transition-all duration-150 ${
              role === key ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {role === "friend" ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">
            Pebble doesn't send reset emails. Ask the person who invited you to reset your password in{" "}
            <strong className="font-bold text-ink">Settings → Friends</strong>.
          </p>
          <Field
            label="Your login email (optional)"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <p className="rounded-2xl bg-mist p-3.5 text-sm text-ink select-all">{requestText}</p>
          <Button type="button" onClick={() => copyText(requestText, "Message copied")}>
            <span className="inline-flex items-center gap-2">
              <Copy className="size-4" aria-hidden="true" /> Copy message for owner
            </span>
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">
            Set a new <code className="rounded bg-mist px-1.5 py-0.5 font-mono text-xs text-ink">OWNER_PASSWORD</code> in{" "}
            <code className="rounded bg-mist px-1.5 py-0.5 font-mono text-xs text-ink">pebble-api/.env</code> and run this in the project folder:
          </p>
          <pre className="overflow-x-auto rounded-2xl bg-ink px-3.5 py-3 font-mono text-xs text-white select-all">
            {ownerCommand}
          </pre>
          <Button type="button" onClick={() => copyText(ownerCommand, "Command copied")}>
            <span className="inline-flex items-center gap-2">
              <Copy className="size-4" aria-hidden="true" /> Copy command
            </span>
          </Button>
        </div>
      )}

      <Button type="button" look="quiet" onClick={onClose}>
        Back
      </Button>
    </section>
  );
}
