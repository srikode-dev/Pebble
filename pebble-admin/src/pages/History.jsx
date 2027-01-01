import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import EntryRow from "../components/EntryRow.jsx";
import MonthPicker from "../components/MonthPicker.jsx";
import { SkeletonBlock } from "../components/ui/Skeleton.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import useAccountStore from "../store/accountStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useTransactionStore from "../store/transactionStore.js";
import { dayLabel, monthName } from "../utils/dates.js";
import { formatMoney } from "../utils/money.js";
import useMonth from "../utils/useMonth.js";

const FILTERS = [["all", "All"], ["expense", "Expenses"], ["income", "Income"], ["transfer", "Transfers"]];
const EMPTY_NAMES = { all: "entries", expense: "expenses", income: "income", transfer: "transfers" };

/** The API sends the newest day first, so the groups come out in the right order */
const groupByDate = (entries) => {
  const days = new Map();
  for (const entry of entries) days.set(entry.date, [...(days.get(entry.date) ?? []), entry]);
  return [...days];
};

const spentIn = (entries) => entries.filter(({ type }) => type === "expense").reduce((total, { amount }) => total + amount, 0);

export default function History() {
  const [month, setMonth] = useMonth();
  const [params, setParams] = useSearchParams();
  const filter = Object.hasOwn(EMPTY_NAMES, params.get("type")) ? params.get("type") : "all";
  const { transactions, loading, error, fetchTransactions } = useTransactionStore();
  const { accounts, fetchAccounts } = useAccountStore();
  const { kinds, fetchKinds } = useAccountKindStore();
  const { categories, fetchCategories } = useCategoryStore();

  useEffect(() => {
    fetchTransactions({ month });
  }, [month, fetchTransactions]);

  useEffect(() => {
    fetchAccounts();
    fetchCategories();
    if (kinds.length === 0) fetchKinds();
  }, [fetchAccounts, fetchCategories, kinds.length, fetchKinds]);

  const setFilter = (type) =>
    setParams((current) => {
      current.set("type", type);
      return current;
    }, { replace: true });

  const days = groupByDate(transactions.filter(({ type }) => filter === "all" || type === filter));

  return (
    <div className="flex flex-col gap-3.5 lg:max-w-2xl">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold tracking-tight">History</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </header>

      <div className="flex gap-1 rounded-full bg-stone/65 p-1">
        {FILTERS.map(([type, label]) => (
          <button
            key={type}
            type="button"
            aria-pressed={filter === type}
            onClick={() => setFilter(type)}
            className={`h-10 min-w-0 flex-1 truncate rounded-full px-2 text-xs font-bold transition-all duration-150 sm:text-sm ${
              filter === type ? "bg-ink text-white shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
      {loading && (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
      )}
      {!loading && !error && days.length === 0 && (
        <p className="surface-card p-6 text-center text-muted">No {EMPTY_NAMES[filter]} in {monthName(month)}.</p>
      )}

      {!loading && days.map(([date, entries]) => (
        <section key={date} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between px-1.5 pt-1">
            <h2 className="text-[15px] font-extrabold">{dayLabel(date)}</h2>
            {spentIn(entries) > 0 && <p className="money-num text-[13px] font-semibold text-muted">Spent {formatMoney(spentIn(entries))}</p>}
          </div>
          <div className="surface-card divide-y divide-mist px-4">
            {entries.map((entry) => (
              <EntryRow key={entry._id} entry={entry} accounts={accounts} categories={categories} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
