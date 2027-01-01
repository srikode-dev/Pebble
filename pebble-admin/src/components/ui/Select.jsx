import { Check, ChevronDown, Plus } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

const TRIGGER_STYLES = {
  pill: "h-11 rounded-full border border-ink/[0.07] bg-white px-3.5 text-sm font-bold shadow-[0_1px_4px_rgba(30,38,36,0.05)] hover:border-ink/15 hover:bg-white",
  compact: "h-11 rounded-full border border-ink/[0.07] bg-mist/85 px-3 text-sm font-bold hover:bg-stone/70",
  field: "h-13 w-full rounded-2xl border border-stone bg-white/95 px-3.5 text-base font-semibold shadow-[0_1px_2px_rgba(30,38,36,0.04)] hover:border-muted/50",
  ghost: "-mx-2 h-10 w-[calc(100%-3rem)] rounded-xl px-2 text-xl font-extrabold hover:bg-black/[0.04]",
};

/**
 * Custom dropdown replacing native <select> so menus match Pebble's look on every device.
 * options: [{ value, label, hint?, Icon?, iconClass?, dotClass? }]
 */
export default function Select({
  label,
  ariaLabel,
  options,
  value,
  onChange,
  variant = "field",
  align = "left",
  disabled = false,
  className = "",
  leadingIcon: LeadingIcon,
  footerAction,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const buttonId = useId();
  const listId = useId();

  const selected = options.find((item) => item.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  // Scroll the selected option into view when opening long lists
  useEffect(() => {
    if (!open) return;
    const active = listRef.current?.querySelector('[aria-selected="true"]');
    active?.scrollIntoView({ block: "nearest" });
  }, [open]);

  const moveSelection = (step) => {
    if (!options.length) return;
    const index = options.findIndex((item) => item.value === value);
    const next = options[(index + step + options.length) % options.length];
    if (next) onChange(next.value);
  };

  const handleTriggerKeyDown = (event) => {
    if (disabled) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) setOpen(true);
      else moveSelection(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) setOpen(true);
      else moveSelection(-1);
    }
  };

  const choose = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={`relative ${variant === "field" ? "w-full" : ""} ${className}`}>
      {label && (
        <label htmlFor={buttonId} className="mb-1 block text-[13px] font-semibold text-ink">
          {label}
        </label>
      )}
      <button
        id={buttonId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleTriggerKeyDown}
        className={`flex items-center justify-between gap-2 text-left transition-all duration-150 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${TRIGGER_STYLES[variant]} ${open && variant === "field" ? "border-river ring-4 ring-river/10" : ""}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {LeadingIcon && <LeadingIcon className="size-4 shrink-0 text-river" aria-hidden="true" />}
          {selected?.dotClass && <span className={`size-2.5 shrink-0 rounded-full ${selected.dotClass}`} aria-hidden="true" />}
          {selected?.Icon && (
            <span className={`pebble flex size-6 shrink-0 items-center justify-center ${selected.iconClass ?? "bg-mist"}`}>
              <selected.Icon className="size-3.5" aria-hidden="true" />
            </span>
          )}
          <span className="min-w-0 flex-1 truncate">{selected?.label ?? ""}</span>
        </span>
        <ChevronDown className={`size-4 shrink-0 text-muted transition-transform duration-150 ${open ? "rotate-180 text-river" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          className={`animate-pop-in absolute z-40 mt-1.5 max-w-[calc(100vw-2.5rem)] min-w-full overflow-hidden rounded-2xl border border-ink/[0.08] bg-white p-1.5 shadow-[0_16px_38px_-8px_rgba(30,38,36,0.22)] ${
            align === "right" ? "right-0 min-w-52" : "left-0 min-w-52"
          }`}
        >
          <ul ref={listRef} id={listId} role="listbox" aria-labelledby={buttonId} className="max-h-60 overflow-y-auto">
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <li
                  key={option.value}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => choose(option.value)}
                  className={`flex min-h-10 cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors ${
                    isSelected ? "bg-river/10 font-bold text-river" : "font-semibold text-ink hover:bg-mist"
                  }`}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2.5">
                    {option.dotClass && <span className={`size-2.5 shrink-0 rounded-full ${option.dotClass}`} aria-hidden="true" />}
                    {option.Icon && (
                      <span className={`pebble flex size-7 shrink-0 items-center justify-center ${option.iconClass ?? "bg-mist"}`}>
                        <option.Icon className="size-4" aria-hidden="true" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate">{option.label}</span>
                      {option.hint && <span className="block truncate text-xs font-medium text-muted">{option.hint}</span>}
                    </span>
                  </span>
                  {isSelected && <Check className="size-4 shrink-0 text-river" aria-hidden="true" />}
                </li>
              );
            })}
          </ul>
          {footerAction && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                footerAction.onClick();
              }}
              className="mt-1 flex min-h-10 w-full items-center gap-2 border-t border-mist px-3 py-2 text-sm font-bold text-river transition-colors hover:bg-mist"
            >
              <Plus className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{footerAction.label}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
