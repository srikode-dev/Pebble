import { Calendar } from "lucide-react";
import { useRef } from "react";
import { dayLabel } from "../../utils/dates.js";

/**
 * Clean pill date control that displays friendly text ("Today", "Thu, 14 Jan")
 * while still delegating date picking to the browser's native calendar sheet.
 */
export default function DateField({ value, max, onChange, ariaLabel = "Date" }) {
  const inputRef = useRef(null);

  const openPicker = () => {
    const input = inputRef.current;
    if (!input) return;
    if (typeof input.showPicker === "function") input.showPicker();
    else input.focus();
  };

  return (
    <div className="relative min-w-0">
      <button
        type="button"
        onClick={openPicker}
        className="flex h-11 w-full items-center justify-between gap-2 rounded-full border border-ink/[0.06] bg-mist px-3.5 text-sm font-bold transition-colors hover:bg-stone/70"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Calendar className="size-4 shrink-0 text-river" aria-hidden="true" />
          <span className="truncate">{dayLabel(value)}</span>
        </span>
      </button>
      <input
        ref={inputRef}
        aria-label={ariaLabel}
        type="date"
        max={max}
        value={value}
        onChange={(event) => event.target.value && onChange(event.target.value)}
        tabIndex={-1}
        className="pointer-events-none absolute inset-0 size-full opacity-0"
      />
    </div>
  );
}
