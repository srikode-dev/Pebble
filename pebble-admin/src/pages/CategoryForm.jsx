import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import AmountField from "../components/ui/AmountField.jsx";
import BackHeader from "../components/ui/BackHeader.jsx";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import { SkeletonBlock } from "../components/ui/Skeleton.jsx";
import useCategoryStore from "../store/categoryStore.js";
import { CATEGORY_ICONS, categoryLook } from "../utils/looks.js";
import { toPaise, toRupeeText } from "../utils/money.js";

function IconPicker({ value, onChange }) {
  return (
    <fieldset>
      <legend className="pb-2 text-[13px] font-semibold">Picture</legend>
      <div className="grid grid-cols-6 gap-2">
        {CATEGORY_ICONS.map((key) => {
          const { Icon, className } = categoryLook(key);
          const isSelected = value === key;
          return (
            <button
              key={key}
              type="button"
              aria-label={key}
              aria-pressed={isSelected}
              onClick={() => onChange(key)}
              className={`pebble flex size-11 items-center justify-center transition-all duration-150 active:scale-95 ${
                isSelected ? "scale-105 bg-river text-white ring-4 ring-river/15" : `${className} hover:brightness-95`
              }`}
            >
              <Icon className="size-[22px]" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Form({ category, categories }) {
  const { createCategory, updateCategory } = useCategoryStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    type: category?.type ?? "expense",
    name: category?.name ?? "",
    icon: category?.icon ?? "other",
    limit: category?.monthlyLimit ? toRupeeText(category.monthlyLimit) : "",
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
    const same = categories.find((item) => item._id !== category?._id && item.type === form.type && item.name === name);
    if (same) return setError(same.isArchived ? `${name} is in your archived categories. You can open it again there.` : `You already have ${name}`);

    const monthlyLimit = form.type === "expense" ? toPaise(form.limit) || null : null; // empty or 0 means no limit
    const fields = { name, icon: form.icon, monthlyLimit };
    run(category ? updateCategory(category._id, fields) : createCategory({ ...fields, type: form.type }), "Saved");
  };

  return (
    <form onSubmit={handleSubmit} className="surface-card flex flex-col gap-4 p-5">
      {!category && (
        <div className="grid grid-cols-2 rounded-full bg-mist p-1">
          {["expense", "income"].map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={form.type === type}
              onClick={() => change({ type })}
              className={`h-11 rounded-full font-bold capitalize transition-all duration-150 ${
                form.type === type ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      )}
      <Field label="Name" value={form.name} onChange={(event) => change({ name: event.target.value })} maxLength={40} required />
      {form.type === "expense" && (
        <div>
          <AmountField label="Monthly limit in ₹" placeholder="No limit" value={form.limit} onChange={(event) => change({ limit: event.target.value })} />
          <p className="pt-1.5 text-[13px] text-muted">Leave it empty for no limit. Reports warns you at 80%.</p>
        </div>
      )}
      <IconPicker value={form.icon} onChange={(icon) => change({ icon })} />
      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-3.5 py-2.5 text-sm font-semibold text-warn">{error}</p>}
      <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>

      {category && (
        <>
          <Button
            type="button"
            look="quiet"
            disabled={saving}
            onClick={() => run(updateCategory(category._id, { isArchived: !category.isArchived }), category.isArchived ? "Category is open again" : "Category archived")}
          >
            {category.isArchived ? "Open again" : "Archive category"}
          </Button>
          {!category.isArchived && <p className="text-[13px] text-muted">Archiving hides it when you add entries. Old entries keep it, and you can open it again.</p>}
        </>
      )}
    </form>
  );
}

/** Adds a category at /settings/categories/new, and changes one at /settings/categories/:id */
export default function CategoryForm() {
  const { id } = useParams();
  const { categories, loading, error, fetchCategories } = useCategoryStore();
  const category = categories.find(({ _id }) => _id === id);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return (
    <div className="flex flex-col gap-4 lg:max-w-md">
      <BackHeader title={id ? "Edit category" : "New category"} to="/settings" backName="Settings" />
      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
      {id && !category && !error && (loading ? <SkeletonBlock className="h-72" /> : <p className="text-muted">Category not found.</p>)}
      {(!id || category) && <Form key={id} category={category} categories={categories} />}
    </div>
  );
}
