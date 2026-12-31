import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import EntryRow from "../components/EntryRow.jsx";
import MonthPicker from "../components/MonthPicker.jsx";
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
  const { categories, fetchCategories } = useCategoryStore();

  useEffect(() => {
    fetchTransactions({ month });
  }, [month, fetchTransactions]);

  useEffect(() => {
    fetchAccounts();
    fetchCategories();
  }, [fetchAccounts, fetchCategories]);

  const setFilter = (type) =>
    setParams((current) => {
      current.set("type", type);
      return current;
    }, { replace: true });

  const days = groupByDate(transactions.filter(({ type }) => filter === "all" || type === filter));

  return (
    <div className="flex flex-col gap-3 lg:max-w-2xl">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold tracking-tight">History</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </header>

      <div className="flex gap-1.5">
        {FILTERS.map(([type, label]) => (
          <button
            key={type}
            type="button"
            aria-pressed={filter === type}
            onClick={() => setFilter(type)}
            className={`h-11 flex-auto rounded-full px-2.5 text-[15px] font-bold ${filter === type ? "bg-ink text-white" : "bg-white"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="font-semibold text-warn">{error}</p>}
      {loading && <p className="py-4 text-muted">Loading...</p>}
      {!loading && !error && days.length === 0 && <p className="py-4 text-muted">No {EMPTY_NAMES[filter]} in {monthName(month)}.</p>}

      {!loading && days.map(([date, entries]) => (
        <section key={date} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between px-1 pt-1">
            <h2 className="font-extrabold">{dayLabel(date)}</h2>
            {spentIn(entries) > 0 && <p className="text-[13px] font-semibold text-muted">Spent {formatMoney(spentIn(entries))}</p>}
          </div>
          <div className="rounded-[28px] bg-white px-4">
            {entries.map((entry) => (
              <EntryRow key={entry._id} entry={entry} accounts={accounts} categories={categories} />
            ))}
          </div>
        </section>
      ))}

      <Link to="/history/archive" className="flex h-11 items-center justify-center font-bold text-river">Deleted entries</Link>
    </div>
  );
}
