import { Ellipsis } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import useFriendStore from "../store/friendStore.js";
import { dayAndMonth, timeToDate, today } from "../utils/dates.js";
import TemporaryPasswordField from "./TemporaryPasswordField.jsx";
import Button from "./ui/Button.jsx";

const statusOf = ({ isActive, lastLoginAt }) => {
  if (!isActive) return "Paused";
  if (!lastLoginAt) return "Not logged in yet";
  const date = timeToDate(lastLoginAt);
  return `Last login ${date === today() ? "today" : dayAndMonth(date)}`;
};

/** One friend, with a menu to pause, allow or reset. onReset gets the new login to pass on. */
export default function FriendCard({ friend, onReset }) {
  const { setFriendActive, resetFriendPassword } = useFriendStore();
  const [open, setOpen] = useState(null); // null, "menu", "pause" or "reset"
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const { id, name, email, isActive } = friend;

  const run = async (request, onSuccess) => {
    setSaving(true);
    const result = await request;
    setSaving(false);
    if (!result.success) return toast.error(result.message);
    setOpen(null);
    onSuccess();
  };

  const setActive = (value) => run(setFriendActive(id, value), () => toast.success(value ? `${name} can log in again` : `${name} is paused`));

  const handleReset = (event) => {
    event.preventDefault();
    run(resetFriendPassword(id, password), () => {
      onReset({ name, email, temporaryPassword: password });
      setPassword("");
    });
  };

  return (
    <article className="surface-card p-4">
      <div className="flex items-center gap-3">
        <span className={`pebble flex size-12 shrink-0 items-center justify-center font-extrabold ${isActive ? "bg-slate" : "bg-stone text-muted"}`} aria-hidden="true">
          {name[0].toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-bold">{name}</h2>
          <p className="truncate text-[13px] text-muted">{email}</p>
          <p className="text-[13px] text-muted">{statusOf(friend)}</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(open ? null : "menu")}
          aria-expanded={open !== null}
          aria-label={`Options for ${name}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mist transition-colors hover:bg-stone/70"
        >
          <Ellipsis className="size-[22px]" aria-hidden="true" />
        </button>
      </div>

      {open === "menu" && (
        <div className="grid grid-cols-2 gap-2 pt-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => (isActive ? setOpen("pause") : setActive(true))}
            className="h-11 rounded-full bg-mist font-bold transition-colors hover:bg-stone/70"
          >
            {isActive ? "Pause" : "Allow again"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => setOpen("reset")}
            className="h-11 rounded-full bg-mist font-bold transition-colors hover:bg-stone/70"
          >
            Reset password
          </button>
        </div>
      )}

      {open === "pause" && (
        <div className="flex flex-col gap-3 pt-3">
          <p className="text-sm text-muted">Pause {name}? They are logged out and can't log in. Their data stays safe, and you can allow them again.</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={saving} onClick={() => setActive(false)} className="h-11 rounded-full bg-ink font-bold text-white transition-opacity hover:opacity-90">
              Yes, pause
            </button>
            <button type="button" disabled={saving} onClick={() => setOpen(null)} className="h-11 rounded-full bg-mist font-bold transition-colors hover:bg-stone/70">
              Cancel
            </button>
          </div>
        </div>
      )}

      {open === "reset" && (
        <form onSubmit={handleReset} className="flex flex-col gap-3 pt-3">
          <p className="text-sm text-muted">Reset the password of {name}? They are logged out everywhere and need the new temporary password.</p>
          <TemporaryPasswordField value={password} onChange={setPassword} />
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Yes, reset password"}</Button>
          <button type="button" disabled={saving} onClick={() => setOpen(null)} className="h-11 rounded-full font-bold text-muted hover:text-ink">
            Cancel
          </button>
        </form>
      )}
    </article>
  );
}
