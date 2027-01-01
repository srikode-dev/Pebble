import { Delete } from "lucide-react";
import { useEffect } from "react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "delete"];

/** Returns the new amount text after a key press */
const pressKey = (text, key) => {
  if (key === "delete") return text.slice(0, -1);
  if (key === ".") return text.includes(".") ? text : `${text || "0"}.`;
  if (/\.\d\d$/.test(text)) return text; // already two decimals
  if (text.replace(".", "").length >= 8) return text; // long enough
  return text === "0" ? key : text + key;
};

export default function NumberPad({ value, onChange }) {
  // On a computer, the real keyboard works too
  useEffect(() => {
    const handleKey = (event) => {
      if (event.target.closest?.("input, select") || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key === "Backspace" ? "delete" : event.key;
      if (KEYS.includes(key)) onChange(pressKey(value, key));
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [value, onChange]);

  return (
    <div className="grid grid-cols-3 gap-1.5">
      {KEYS.map((key) => (
        <button
          key={key}
          type="button"
          aria-label={key === "delete" ? "Delete last digit" : undefined}
          onClick={() => onChange(pressKey(value, key))}
          className="money-num flex h-12 touch-manipulation items-center justify-center rounded-2xl bg-mist/75 text-2xl font-bold transition-all duration-100 hover:bg-stone/70 active:scale-95 active:bg-stone"
        >
          {key === "delete" ? <Delete className="size-6" aria-hidden="true" /> : key}
        </button>
      ))}
    </div>
  );
}
