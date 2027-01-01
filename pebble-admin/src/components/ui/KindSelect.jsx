import { useEffect, useState } from "react";
import { toast } from "sonner";
import useAccountKindStore from "../../store/accountKindStore.js";
import { ACCOUNT_ICONS, ACCOUNT_TYPES, accountLook } from "../../utils/looks.js";
import Field from "./Field.jsx";
import Select from "./Select.jsx";

/** Chooses what kind of account it is, with inline "Other (Add new kind)" right from the dropdown */
export default function KindSelect({ value, onChange, disabled = false }) {
  const { kinds, fetchKinds, createKind } = useAccountKindStore();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [hint, setHint] = useState("");
  const [icon, setIcon] = useState("holding");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (kinds.length === 0) fetchKinds();
  }, [kinds.length, fetchKinds]);

  const activeKinds = kinds.filter((item) => !item.isArchived || item.key === value);
  const options = (activeKinds.length
    ? activeKinds.map((item) => {
        const preset = accountLook(item.icon);
        return { value: item.key, label: item.name, hint: item.hint || preset.hint, Icon: preset.Icon, iconClass: preset.className };
      })
    : ACCOUNT_TYPES.map((type) => {
        const preset = accountLook(type);
        return { value: type, label: preset.label, hint: preset.hint, Icon: preset.Icon, iconClass: preset.className };
      })
  );

  const handleAddKind = async () => {
    const trimmed = name.trim();
    if (!trimmed) return setError("Enter a kind name");
    setError("");
    setSaving(true);
    const result = await createKind({ name: trimmed, icon, hint: hint.trim() });
    setSaving(false);
    if (!result.success) return setError(result.message);
    onChange(result.accountKind.key);
    toast.success(`Added "${result.accountKind.name}"`);
    setName("");
    setHint("");
    setAdding(false);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <Select
        label="Kind of account"
        value={value}
        onChange={onChange}
        options={options}
        variant="field"
        disabled={disabled}
        footerAction={{ label: "Other (Add new kind)", onClick: () => setAdding(true) }}
      />

      {adding && (
        <div className="animate-pop-in flex flex-col gap-3 rounded-2xl border border-river/25 bg-mist/70 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-ink">New account kind</p>
            <button type="button" onClick={() => setAdding(false)} className="text-xs font-bold text-muted hover:text-ink">
              Cancel
            </button>
          </div>
          <Field
            label="Kind name"
            placeholder="e.g. Daily returns, Joint, Investment"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
          />
          <Field
            label="Short description (optional)"
            placeholder="e.g. Held until rent due date"
            value={hint}
            onChange={(event) => setHint(event.target.value)}
            maxLength={40}
          />
          <div>
            <p className="pb-1.5 text-[13px] font-semibold">Colour & icon</p>
            <div className="flex flex-wrap gap-2">
              {ACCOUNT_ICONS.map((key) => {
                const { Icon, className } = accountLook(key);
                const selected = icon === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={key}
                    aria-pressed={selected}
                    onClick={() => setIcon(key)}
                    className={`pebble flex size-10 items-center justify-center transition-all ${
                      selected ? "scale-105 bg-river text-white ring-4 ring-river/15" : className
                    }`}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
          {error && <p role="alert" className="text-xs font-semibold text-warn">{error}</p>}
          <button
            type="button"
            disabled={saving}
            onClick={handleAddKind}
            className="h-11 rounded-full bg-river text-sm font-extrabold text-white transition-all hover:brightness-110 disabled:bg-stone disabled:text-muted"
          >
            {saving ? "Adding..." : "Save & select kind"}
          </button>
        </div>
      )}
    </div>
  );
}
