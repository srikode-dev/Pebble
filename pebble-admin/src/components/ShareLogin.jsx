import { toast } from "sonner";
import Button from "./ui/Button.jsx";

/** Shown once after adding a friend or resetting a password. The password can't be looked up later. */
export default function ShareLogin({ login, onDone }) {
  const { name, email, temporaryPassword } = login;
  const message = `Pebble: ${window.location.origin}\nEmail: ${email}\nTemporary password: ${temporaryPassword}\nYou choose your own password when you log in.`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Copied");
    } catch {
      toast.error("Copying is not allowed here. Please select the text instead.");
    }
  };

  return (
    <section role="status" className="flex flex-col gap-3 rounded-[28px] border border-ink/[0.06] bg-moss p-5 shadow-sm">
      <h2 className="text-lg font-extrabold tracking-tight">Send this to {name}</h2>
      <p className="rounded-2xl bg-white p-3.5 text-[15px] break-words whitespace-pre-line select-all shadow-[0_1px_2px_rgba(30,38,36,0.04)]">
        {message}
      </p>
      <p className="text-[13px]">Copy it now. The password can't be shown again.</p>
      <Button type="button" onClick={copy}>Copy</Button>
      <button type="button" onClick={onDone} className="h-11 rounded-full font-bold text-ink/80 hover:text-ink">Done</button>
    </section>
  );
}
