import { makeTemporaryPassword } from "../utils/temporaryPassword.js";
import Field from "./ui/Field.jsx";

/** The password is visible on purpose: the owner has to pass it on, and it stops working after the first login */
export default function TemporaryPasswordField({ value, onChange }) {
  return (
    <div className="flex items-end gap-2">
      <div className="min-w-0 flex-1">
        <Field
          label="Temporary password"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          minLength={8}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
      </div>
      <button
        type="button"
        onClick={() => onChange(makeTemporaryPassword())}
        className="h-13 shrink-0 rounded-2xl border border-ink/[0.06] bg-mist px-4 font-bold transition-colors hover:bg-stone/70"
      >
        Suggest
      </button>
    </div>
  );
}
