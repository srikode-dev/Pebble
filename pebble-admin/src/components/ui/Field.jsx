import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

/** A labelled input. Text is 16px so iPhones don't zoom in when you tap it. */
export default function Field({ label, className = "", type, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink">
      {label}
      <span className="relative flex items-center">
        <input
          {...inputProps}
          type={isPassword && visible ? "text" : type}
          className={`h-13 w-full rounded-2xl border border-stone bg-white/95 px-3.5 text-base font-medium shadow-[0_1px_2px_rgba(30,38,36,0.04)] transition-all duration-150 placeholder:text-muted/60 hover:border-muted/50 focus:border-river focus:bg-white focus:ring-4 focus:ring-river/10 focus:outline-none ${isPassword ? "pr-12" : ""} ${className}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-1.5 flex size-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-mist hover:text-ink"
          >
            {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        )}
      </span>
    </label>
  );
}
