import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import CategoryPicker from "../components/CategoryPicker.jsx";
import NumberPad from "../components/NumberPad.jsx";
import TransferAccounts from "../components/TransferAccounts.jsx";
import Button from "../components/ui/Button.jsx";
import DateField from "../components/ui/DateField.jsx";
import Select from "../components/ui/Select.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import useAccountStore from "../store/accountStore.js";
import useAuthStore from "../store/authStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useReportStore from "../store/reportStore.js";
import useTransactionStore from "../store/transactionStore.js";
import { today } from "../utils/dates.js";
import { creditUsed, isCreditAccount, toAccountOption } from "../utils/looks.js";
import { formatMoney, formatTyped, toPaise, toRupeeText } from "../utils/money.js";
import { sizeFor } from "../utils/sizeFor.js";

const TYPES = ["expense", "income", "transfer"];

/** Computes what is available in `account` before the entry currently being edited */
const availableIn = (account, oldEntry, isEditing) => {
  if (!account) return null;
  let balance = account.statement.closing;
  if (isEditing && oldEntry) {
    if (oldEntry.accountId === account._id) {
      balance += oldEntry.type === "income" ? -oldEntry.amount : oldEntry.amount;
    }
    if (oldEntry.type === "transfer" && oldEntry.toAccountId === account._id) {
      balance -= oldEntry.amount;
    }
  }
  return balance;
};

/** Adds a new entry at /add, and edits an existing one at /entries/:id */
export default function AddEntry() {
  const { id } = useParams();
  const location = useLocation();
  const oldEntry = location.state?.entry;
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { accounts, error: accountError, fetchAccounts } = useAccountStore();
  const { kinds, fetchKinds } = useAccountKindStore();
  const { categories, error: categoryError, fetchCategories } = useCategoryStore();
  const { saveTransaction, deleteTransaction, restoreTransaction, refreshTransactions, fetchArchive } = useTransactionStore();

  const [form, setForm] = useState({
    type: oldEntry?.type ?? location.state?.type ?? "expense",
    amount: oldEntry ? toRupeeText(oldEntry.amount) : "",
    accountId: oldEntry?.accountId ?? location.state?.accountId ?? user.defaultAccountId ?? "",
    toAccountId: oldEntry?.toAccountId ?? location.state?.toAccountId ?? "",
    categoryId: oldEntry?.categoryId ?? "",
    date: oldEntry?.date ?? today(),
    note: oldEntry?.note ?? "",
  });
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const isLocked = useRef(false);

  useEffect(() => {
    fetchAccounts();
    fetchCategories();
    fetchKinds();
  }, [fetchAccounts, fetchCategories, fetchKinds]);

  // Someone opened /entries/:id directly, so we don't have the entry
  useEffect(() => {
    if (id && !oldEntry) navigate("/history", { replace: true });
  }, [id, oldEntry, navigate]);

  const change = (changes) => {
    setSubmitError("");
    setForm((current) => ({ ...current, ...changes }));
  };

  const isTransfer = form.type === "transfer";
  const isOutflow = form.type === "expense" || isTransfer;
  // Archived ones are hidden, unless this entry already uses them
  const activeAccounts = accounts.filter(({ _id, isArchived }) => !isArchived || [form.accountId, form.toAccountId].includes(_id));
  const choices = categories.filter(({ _id, type, isArchived }) => type === form.type && (!isArchived || _id === form.categoryId));

  // Ensure a valid accountId is selected once accounts load
  useEffect(() => {
    if (activeAccounts.length > 0 && !activeAccounts.some(({ _id }) => _id === form.accountId)) {
      setForm((current) => ({ ...current, accountId: activeAccounts[0]._id }));
    }
  }, [activeAccounts, form.accountId]);

  const selectedAccount = activeAccounts.find(({ _id }) => _id === form.accountId);
  // Until the person chooses, a transfer goes to the first other account
  const toAccountId =
    (form.toAccountId && form.toAccountId !== form.accountId ? form.toAccountId : null) ||
    activeAccounts.find(({ _id }) => _id !== form.accountId)?._id;

  const accountOptions = activeAccounts.map((account) => toAccountOption(account, kinds));

  const enteredPaise = toPaise(form.amount);
  const selectedIsCredit = isCreditAccount(selectedAccount, kinds);
  const balanceBefore = availableIn(selectedAccount, oldEntry, Boolean(id));
  const available = selectedAccount
    ? selectedIsCredit
      ? selectedAccount.creditLimit != null
        ? selectedAccount.creditLimit + balanceBefore
        : null
      : balanceBefore
    : null;
  const insufficient = Boolean(isOutflow && selectedAccount && available !== null && enteredPaise > available);
  const balanceMessage = insufficient
    ? `Not enough ${selectedIsCredit ? "credit limit on" : "money in"} ${selectedAccount.name} (${formatMoney(Math.max(0, available))} available)`
    : "";

  const amountText = formatTyped(form.amount);
  const isReady =
    enteredPaise > 0 &&
    !insufficient &&
    form.date &&
    form.accountId &&
    (isTransfer ? toAccountId && toAccountId !== form.accountId : form.categoryId);

  // Back to the page this was opened from. "default" means it was opened directly.
  const close = () => (location.key === "default" ? navigate("/", { replace: true }) : navigate(-1));

  /** Runs one save or delete at a time. The ref locks at once, so even a very fast double tap can't save twice. */
  const runOnce = async (request) => {
    if (isLocked.current) return;
    isLocked.current = true;
    setSubmitError("");
    setIsSaving(true);
    try {
      const result = await request();
      if (!result.success) {
        setSubmitError(result.message);
        toast.error(result.message);
        return;
      }
      result.showDone();
      close();
    } finally {
      isLocked.current = false;
      setIsSaving(false);
    }
  };

  const handleSave = () => runOnce(async () => {
    const { type, accountId, categoryId, date, note } = form;
    const target = isTransfer ? { toAccountId } : { categoryId };
    const result = await saveTransaction({ type, amount: enteredPaise, accountId, date, note, ...target }, id);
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

  const alertMessage = submitError || balanceMessage || accountError || categoryError;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-3.5 bg-white px-4.5 pt-4 pb-5 sm:px-5 lg:my-8 lg:min-h-0 lg:rounded-[32px] lg:border lg:border-ink/[0.06] lg:shadow-[0_18px_50px_-14px_rgba(30,38,36,0.14)]">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight">{id ? "Edit entry" : "Add entry"}</h1>
          {oldEntry && <p className="text-[13px] text-muted">{oldEntry.code}</p>}
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="flex size-11 items-center justify-center rounded-full bg-mist transition-colors hover:bg-stone/70 active:scale-95"
        >
          <X className="size-[22px]" aria-hidden="true" />
        </button>
      </header>

      <div className="grid grid-cols-3 rounded-full bg-mist p-1">
        {TYPES.map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={form.type === type}
            onClick={() => type !== form.type && change({ type, categoryId: "" })}
            className={`h-11 rounded-full font-bold capitalize transition-all duration-150 ${
              form.type === type ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="py-1 text-center">
        <p
          aria-live="polite"
          className={`money-num ${sizeFor(amountText, ["text-6xl", "text-5xl", "text-[42px]", "text-4xl"])} leading-[4rem] font-extrabold tracking-tighter ${
            insufficient ? "text-warn" : ""
          }`}
        >
          {amountText}
        </p>
        {isTransfer && <p className="text-[13px] text-muted">Moves money, not counted as spending</p>}
        {!isTransfer && selectedAccount && (
          <p className={`money-num text-[13px] ${insufficient ? "font-bold text-warn" : "text-muted"}`}>
            {selectedIsCredit
              ? selectedAccount.creditLimit != null
                ? `${selectedAccount.name}: ${formatMoney(Math.max(0, available))} credit available (${formatMoney(creditUsed(balanceBefore))} used)`
                : `${selectedAccount.name}: ${formatMoney(creditUsed(balanceBefore))} used`
              : `${selectedAccount.name}: ${formatMoney(available)} available`}
          </p>
        )}
      </div>

      {isTransfer ? (
        <TransferAccounts
          accounts={activeAccounts}
          from={form.accountId}
          to={toAccountId}
          onChange={change}
          insufficient={insufficient}
          fromBalance={balanceBefore}
        />
      ) : (
        <CategoryPicker categories={choices} value={form.categoryId} onChange={(categoryId) => change({ categoryId })} />
      )}

      <div className={`grid items-center gap-2 ${isTransfer ? "" : "grid-cols-[1.3fr_1fr]"}`}>
        {!isTransfer && accountOptions.length > 0 && (
          <Select
            ariaLabel="Account"
            value={form.accountId}
            onChange={(accountId) => change({ accountId })}
            options={accountOptions}
            variant="compact"
          />
        )}
        <DateField value={form.date} max={today()} onChange={(date) => change({ date })} />
      </div>

      <input
        aria-label="Note"
        placeholder="Add note (optional)"
        maxLength={100}
        value={form.note}
        onChange={(event) => change({ note: event.target.value })}
        className="h-11 w-full rounded-full border border-ink/[0.06] bg-mist px-4 text-base font-semibold transition-all placeholder:text-muted/70 focus:border-river focus:bg-white focus:ring-4 focus:ring-river/10 focus:outline-none"
      />

      {alertMessage && (
        <p role="alert" className="rounded-2xl bg-warn/10 px-3.5 py-2.5 text-center text-sm font-semibold text-warn">
          {alertMessage}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-2.5 pt-1">
        <NumberPad value={form.amount} onChange={(amount) => change({ amount })} />
        <Button onClick={handleSave} disabled={!isReady || isSaving}>
          {isSaving ? "Saving..." : isTransfer ? `Move ${amountText}` : `Save ${form.type}`}
        </Button>
        {id && <Button look="quiet" onClick={handleDelete} disabled={isSaving}>Delete entry</Button>}
      </div>
    </main>
  );
}
