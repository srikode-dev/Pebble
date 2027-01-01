import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import BackHeader from "../components/ui/BackHeader.jsx";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import { SkeletonBlock } from "../components/ui/Skeleton.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import { ACCOUNT_ICONS, accountLook } from "../utils/looks.js";

function Form({ kind, kinds }) {
  const { createKind, updateKind } = useAccountKindStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: kind?.name ?? "",
    hint: kind?.hint ?? "",
    icon: kind?.icon ?? "holding",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const change = (changes) => setForm((current) => ({ ...current, ...changes }));

  const run = async (request, message) => {
    setError("");
    setSaving(true);
    const result = await request;
    setSaving(false);
    if (!result.success) return setError(result.message);
    toast.success(message);
    navigate("/settings");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const same = kinds.find((item) => item._id !== kind?._id && item.name.toLowerCase() === name.toLowerCase());
    if (same) return setError(same.isArchived ? `${name} is archived. You can open it again there.` : `You already have ${name}`);

    const fields = { name, icon: form.icon, hint: form.hint.trim() };
    run(kind ? updateKind(kind._id, fields) : createKind(fields), "Saved");
  };

  return (
    <form onSubmit={handleSubmit} className="surface-card flex flex-col gap-4 p-5">
      <Field
        label="Kind name"
        placeholder="e.g. Salary, Temp holding, Bills & rent"
        value={form.name}
        onChange={(event) => change({ name: event.target.value })}
        maxLength={40}
        required
      />
      <Field
        label="Description (optional)"
        placeholder="e.g. Held until payment date"
        value={form.hint}
        onChange={(event) => change({ hint: event.target.value })}
        maxLength={40}
      />

      <fieldset>
        <legend className="pb-2 text-[13px] font-semibold">Colour & icon</legend>
        <div className="flex flex-wrap gap-2.5">
          {ACCOUNT_ICONS.map((key) => {
            const { Icon, className } = accountLook(key);
            const selected = form.icon === key;
            return (
              <button
                key={key}
                type="button"
                aria-label={key}
                aria-pressed={selected}
                onClick={() => change({ icon: key })}
                className={`pebble flex size-11 items-center justify-center transition-all duration-150 active:scale-95 ${
                  selected ? "scale-105 bg-river text-white ring-4 ring-river/15" : `${className} hover:brightness-95`
                }`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </fieldset>

      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-3.5 py-2.5 text-sm font-semibold text-warn">{error}</p>}
      <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>

      {kind && (
        <>
          <Button
            type="button"
            look="quiet"
            disabled={saving}
            onClick={() => run(updateKind(kind._id, { isArchived: !kind.isArchived }), kind.isArchived ? "Kind is open again" : "Kind archived")}
          >
            {kind.isArchived ? "Open again" : "Archive kind"}
          </Button>
          {!kind.isArchived && <p className="text-[13px] text-muted">Archiving hides it when adding new accounts. Existing accounts keep it.</p>}
        </>
      )}
    </form>
  );
}

/** Master page for adding/editing Account Kinds at /settings/account-kinds/* */
export default function AccountKindForm() {
  const { id } = useParams();
  const { kinds, loading, error, fetchKinds } = useAccountKindStore();
  const kind = kinds.find(({ _id }) => _id === id);

  useEffect(() => {
    fetchKinds();
  }, [fetchKinds]);

  return (
    <div className="flex flex-col gap-4 lg:max-w-md">
      <BackHeader title={id ? "Edit account kind" : "New account kind"} to="/settings" backName="Settings" />
      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
      {id && !kind && !error && (loading ? <SkeletonBlock className="h-64" /> : <p className="text-muted">Account kind not found.</p>)}
      {(!id || kind) && <Form key={id} kind={kind} kinds={kinds} />}
    </div>
  );
}
