import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import CategoryPicker from "../components/CategoryPicker.jsx";
import NumberPad from "../components/NumberPad.jsx";
import TransferAccounts from "../components/TransferAccounts.jsx";
import Button from "../components/ui/Button.jsx";
import useAccountStore from "../store/accountStore.js";
import useAuthStore from "../store/authStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useReportStore from "../store/reportStore.js";
import useTransactionStore from "../store/transactionStore.js";
import { today } from "../utils/dates.js";
import { formatTyped, toPaise, toRupeeText } from "../utils/money.js";
import { sizeFor } from "../utils/sizeFor.js";

const TYPES = ["expense", "income", "transfer"];
const PILL = "h-11 w-full min-w-0 rounded-full bg-mist px-3 text-base font-bold";

/** Adds a new entry at /add, and edits an existing one at /entries/:id */
export default function AddEntry() {
  const { id } = useParams();
  const location = useLocation();
  const oldEntry = location.state?.entry;
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { accounts, error: accountError, fetchAccounts } = useAccountStore();
  const { categories, error: categoryError, fetchCategories } = useCategoryStore();
  const { saveTransaction, deleteTransaction, restoreTransaction, refreshTransactions, fetchArchive } = useTransactionStore();

  const [form, setForm] = useState({
    type: oldEntry?.type ?? location.state?.type ?? "expense",
    amount: oldEntry ? toRupeeText(oldEntry.amount) : "",
    accountId: oldEntry?.accountId ?? location.state?.accountId ?? user.defaultAccountId,
    toAccountId: oldEntry?.toAccountId ?? "",
    categoryId: oldEntry?.categoryId ?? "",
    date: oldEntry?.date ?? today(),
    note: oldEntry?.note ?? "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const isLocked = useRef(false);

  useEffect(() => {
    fetchAccounts();
    fetchCategories();
  }, [fetchAccounts, fetchCategories]);

  // Someone opened /entries/:id directly, so we don't have the entry
  useEffect(() => {
    if (id && !oldEntry) navigate("/history", { replace: true });
  }, [id, oldEntry, navigate]);

  const change = (changes) => setForm((current) => ({ ...current, ...changes }));
  const isTransfer = form.type === "transfer";
  // Archived ones are hidden, unless this entry already uses them
  const activeAccounts = accounts.filter(({ _id, isArchived }) => !isArchived || [form.accountId, form.toAccountId].includes(_id));
  const choices = categories.filter(({ _id, type, isArchived }) => type === form.type && (!isArchived || _id === form.categoryId));
  // Until the person chooses, a transfer goes to the first other account
  const toAccountId = form.toAccountId || activeAccounts.find(({ _id }) => _id !== form.accountId)?._id;

  const amountText = formatTyped(form.amount);
  const isReady = toPaise(form.amount) > 0 && form.date && form.accountId && (isTransfer ? toAccountId : form.categoryId);

  // Back to the page this was opened from. "default" means it was opened directly.
  const close = () => (location.key === "default" ? navigate("/", { replace: true }) : navigate(-1));

  /** Runs one save or delete at a time. The ref locks at once, so even a very fast double tap can't save twice. */
  const runOnce = async (request) => {
    if (isLocked.current) return;
    isLocked.current = true;
    setIsSaving(true);
    const result = await request();
    isLocked.current = false;
    setIsSaving(false);

    if (!result.success) return toast.error(result.message);
    result.showDone();
    close();
  };

  const handleSave = () => runOnce(async () => {
    const { type, accountId, categoryId, date, note } = form;
    const target = isTransfer ? { toAccountId } : { categoryId };
    const result = await saveTransaction({ type, amount: toPaise(form.amount), accountId, date, note, ...target }, id);
    return { ...result, showDone: () => toast.success("Saved") };
  });

  const handleUndo = async () => {
    const result = await restoreTransaction(id);
    if (!result.success) return toast.error(result.message);
    toast.success("Entry is back");
    // Another page is open by now. Refresh them all, so it shows the entry at once.
    useReportStore.getState().fetchDashboard();
    refreshTransactions();
    fetchArchive();
  };

  // No question first: a deleted entry goes to the archive, so it can always come back
  const handleDelete = () => runOnce(async () => {
    const result = await deleteTransaction(id);
    const undo = { label: "Undo", onClick: handleUndo };
    return { ...result, showDone: () => toast("Entry deleted", { duration: 8000, action: undo }) };
  });

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-3 bg-white px-5 pt-4 pb-5 lg:my-8 lg:min-h-0 lg:rounded-[32px]">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight">{id ? "Edit entry" : "Add entry"}</h1>
          {oldEntry && <p className="text-[13px] text-muted">{oldEntry.code}</p>}
        </div>
        <button type="button" onClick={close} aria-label="Close" className="flex size-11 items-center justify-center rounded-full bg-mist">
          <X className="size-[22px]" aria-hidden="true" />
        </button>
      </header>

      <div className="grid grid-cols-3 rounded-full bg-stone p-1">
        {TYPES.map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={form.type === type}
            onClick={() => type !== form.type && change({ type, categoryId: "" })}
            className={`h-11 rounded-full font-bold capitalize ${form.type === type ? "bg-white" : "text-muted"}`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="text-center">
        <p aria-live="polite" className={`${sizeFor(amountText, ["text-6xl", "text-5xl", "text-[42px]", "text-4xl"])} leading-[4rem] font-extrabold tracking-tighter`}>
          {amountText}
        </p>
        {isTransfer && <p className="text-[13px] text-muted">Moves money, not counted as spending</p>}
      </div>

      {(accountError || categoryError) && <p role="alert" className="text-center font-semibold text-warn">{accountError || categoryError}</p>}

      {isTransfer ? (
        <TransferAccounts accounts={activeAccounts} from={form.accountId} to={toAccountId} onChange={change} />
      ) : (
        <CategoryPicker categories={choices} value={form.categoryId} onChange={(categoryId) => change({ categoryId })} />
      )}

      <div className={`grid gap-2 ${isTransfer ? "" : "grid-cols-2"}`}>
        {!isTransfer && (
          <select aria-label="Account" value={form.accountId} onChange={(event) => change({ accountId: event.target.value })} className={PILL}>
            {activeAccounts.map(({ _id, name }) => (
              <option key={_id} value={_id}>{name}</option>
            ))}
          </select>
        )}
        <input aria-label="Date" type="date" max={today()} value={form.date} onChange={(event) => change({ date: event.target.value })} className={PILL} />
      </div>
      <input aria-label="Note" placeholder="Add note (optional)" maxLength={100} value={form.note} onChange={(event) => change({ note: event.target.value })} className={PILL} />

      <div className="mt-auto flex flex-col gap-2">
        <NumberPad value={form.amount} onChange={(amount) => change({ amount })} />
        <Button onClick={handleSave} disabled={!isReady || isSaving}>
          {isSaving ? "Saving..." : isTransfer ? `Move ${amountText}` : `Save ${form.type}`}
        </Button>
        {id && <Button look="quiet" onClick={handleDelete} disabled={isSaving}>Delete entry</Button>}
      </div>
    </main>
  );
}
