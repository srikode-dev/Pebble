import { ChevronLeft, ChevronRight, Landmark } from "lucide-react";
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import EntryRow from "../components/EntryRow.jsx";
import MonthPicker from "../components/MonthPicker.jsx";
import Button from "../components/ui/Button.jsx";
import DateField from "../components/ui/DateField.jsx";
import Select from "../components/ui/Select.jsx";
import { SkeletonBlock } from "../components/ui/Skeleton.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import useAccountStore from "../store/accountStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useTransactionStore from "../store/transactionStore.js";
import { currentMonth, dayLabel, monthName, shiftDays, today, weekRange } from "../utils/dates.js";
import { resolveAccountLook } from "../utils/looks.js";
import { formatMoney } from "../utils/money.js";

const PERIODS = [["day", "Day"], ["week", "Week"], ["month", "Month"], ["range", "Range"]];
const FILTERS = [["all", "All"], ["expense", "Expenses"], ["income", "Income"], ["transfer", "Transfers"]];
const EMPTY_NAMES = { all: "entries", expense: "expenses", income: "income", transfer: "transfers" };

/** The API sends the newest day first, so the groups come out in the right order */
const groupByDate = (entries) => {
  const days = new Map();
  for (const entry of entries) days.set(entry.date, [...(days.get(entry.date) ?? []), entry]);
  return [...days];
};

const spentIn = (entries) => entries.filter(({ type }) => type === "expense").reduce((total, { amount }) => total + amount, 0);

const STEP_BTN =
  "flex size-10 shrink-0 items-center justify-center rounded-full border border-ink/[0.07] bg-mist/70 transition-all hover:bg-stone/70 active:scale-95 disabled:opacity-40 disabled:active:scale-100";

export default function History() {
  const [params, setParams] = useSearchParams();
  const nowDay = today();
  const nowMonth = currentMonth();

  const period = PERIODS.some(([key]) => key === params.get("period")) ? params.get("period") : "month";
  const filter = Object.hasOwn(EMPTY_NAMES, params.get("type")) ? params.get("type") : "all";
  const accountId = params.get("accountId") || "";
  const day = params.get("date") || nowDay;
  const weekOffset = Math.min(0, Number(params.get("week") || 0) || 0);
  const month = params.get("month") || nowMonth;
  const week = weekRange(weekOffset);
  const from = params.get("from") || week.from;
  const to = params.get("to") || nowDay;

  const { transactions, pagination, summary, loading, loadingMore, error, fetchTransactions, loadMoreTransactions } = useTransactionStore();
  const { accounts, fetchAccounts } = useAccountStore();
  const { kinds, fetchKinds } = useAccountKindStore();
  const { categories, fetchCategories } = useCategoryStore();

  const updateParams = (updates) =>
    setParams((current) => {
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === null || value === "") current.delete(key);
        else current.set(key, String(value));
      }
      return current;
    }, { replace: true });

  useEffect(() => {
    const query = {
      ...(filter !== "all" && { type: filter }),
      ...(accountId && { accountId }),
    };
    if (period === "day") query.date = day;
    else if (period === "week") {
      query.from = week.from;
      query.to = week.to > nowDay ? nowDay : week.to;
    } else if (period === "range") {
      query.from = from <= to ? from : to;
      query.to = from <= to ? to : from;
    } else {
      query.month = month;
    }
    fetchTransactions(query);
  }, [period, day, week.from, week.to, nowDay, month, from, to, filter, accountId, fetchTransactions]);

  useEffect(() => {
    fetchAccounts();
    fetchCategories();
    fetchKinds();
  }, [fetchAccounts, fetchCategories, fetchKinds]);

  const accountOptions = [
    { value: "", label: "All accounts", Icon: Landmark, iconClass: "bg-mist text-river" },
    ...accounts.map(({ _id, name, type, purpose }) => {
      const { Icon, className, label } = resolveAccountLook(type, kinds);
      return { value: _id, label: `${name} (${label})`, hint: purpose || label, Icon, iconClass: className };
    }),
  ];

  const days = groupByDate(transactions);

  const emptyMessage = () => {
    const noun = EMPTY_NAMES[filter];
    if (period === "day") return `No ${noun} on ${dayLabel(day)}.`;
    if (period === "week") return `No ${noun} in ${weekOffset === 0 ? "this week" : week.label}.`;
    if (period === "range") return `No ${noun} in this date range.`;
    return `No ${noun} in ${monthName(month)}.`;
  };

  return (
    <div className="flex flex-col gap-3 lg:max-w-2xl">
      <header className="flex items-center justify-between gap-2.5">
        <h1 className="text-[26px] font-extrabold tracking-tight sm:text-[28px]">History</h1>
        {accountOptions.length > 1 && (
          <Select
            ariaLabel="Filter by account"
            value={accountId}
            onChange={(next) => updateParams({ accountId: next })}
            options={accountOptions}
            variant="pill"
            align="right"
            className="max-w-[58%]"
          />
        )}
      </header>

      {/* Unified compact filter bar */}
      <section className="surface-card flex flex-col gap-2 p-3">
        <div className="grid grid-cols-4 gap-1 rounded-full bg-mist p-1">
          {PERIODS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={period === key}
              onClick={() => updateParams({ period: key })}
              className={`h-9 rounded-full text-xs font-bold transition-all duration-150 sm:text-sm ${
                period === key ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {period === "day" && (
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Previous day" onClick={() => updateParams({ date: shiftDays(day, -1) })} className={STEP_BTN}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <div className="min-w-0 flex-1">
              <DateField value={day} max={nowDay} onChange={(next) => updateParams({ date: next })} ariaLabel="Filter date" />
            </div>
            <button
              type="button"
              aria-label="Next day"
              disabled={day >= nowDay}
              onClick={() => updateParams({ date: shiftDays(day, 1) })}
              className={STEP_BTN}
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {period === "week" && (
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Previous week" onClick={() => updateParams({ week: weekOffset - 1 })} className={STEP_BTN}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <div className="flex h-10 min-w-0 flex-1 items-center justify-center rounded-full bg-mist/75 px-3 text-center text-xs font-bold sm:text-sm">
              <span className="truncate">
                {weekOffset === 0 ? "This week" : weekOffset === -1 ? "Last week" : "Week"} · {week.label}
              </span>
            </div>
            <button
              type="button"
              aria-label="Next week"
              disabled={weekOffset >= 0}
              onClick={() => updateParams({ week: weekOffset + 1 })}
              className={STEP_BTN}
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {period === "range" && (
          <div className="grid grid-cols-2 gap-2">
            <DateField value={from} max={to} onChange={(next) => updateParams({ from: next })} ariaLabel="From date" />
            <DateField
              value={to}
              max={nowDay}
              onChange={(next) => updateParams({ to: next, ...(next < from && { from: next }) })}
              ariaLabel="To date"
            />
          </div>
        )}

        <div className="grid grid-cols-4 gap-1 rounded-full bg-mist p-1">
          {FILTERS.map(([type, label]) => (
            <button
              key={type}
              type="button"
              aria-pressed={filter === type}
              onClick={() => updateParams({ type })}
              className={`h-9 truncate rounded-full px-1.5 text-xs font-bold transition-all duration-150 sm:text-sm ${
                filter === type ? "bg-ink text-white shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {(period === "month" || (!loading && !error && pagination.total > 0)) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            {period === "month" ? (
              <MonthPicker month={month} onChange={(next) => updateParams({ month: next })} />
            ) : (
              <span className="money-num px-1 text-xs font-semibold text-muted">
                {pagination.total} {pagination.total === 1 ? "entry" : "entries"}
              </span>
            )}
            <span className="money-num flex items-center gap-2.5 px-1 text-xs font-bold">
              {period === "month" && !loading && (
                <span className="font-semibold text-muted">
                  {pagination.total} {pagination.total === 1 ? "entry" : "entries"}
                </span>
              )}
              {summary.income > 0 && <span className="text-income">+{formatMoney(summary.income)}</span>}
              {summary.spent > 0 && <span className="text-ink">−{formatMoney(summary.spent)}</span>}
            </span>
          </div>
        )}
      </section>

      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
      {loading && (
        <div className="flex flex-col gap-2.5" aria-busy="true" aria-label="Loading">
          <SkeletonBlock className="h-24" />
          <SkeletonBlock className="h-24" />
        </div>
      )}
      {!loading && !error && days.length === 0 && (
        <p className="surface-card p-6 text-center text-sm text-muted">{emptyMessage()}</p>
      )}

      {!loading && days.map(([date, entries]) => (
        <section key={date} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between px-1.5 pt-0.5">
            <h2 className="text-sm font-extrabold">{dayLabel(date)}</h2>
            {spentIn(entries) > 0 && <p className="money-num text-xs font-semibold text-muted">Spent {formatMoney(spentIn(entries))}</p>}
          </div>
          <div className="surface-card divide-y divide-mist px-4">
            {entries.map((entry) => (
              <EntryRow key={entry._id} entry={entry} accounts={accounts} categories={categories} />
            ))}
          </div>
        </section>
      ))}

      {!loading && pagination.hasMore && (
        <Button look="quiet" onClick={loadMoreTransactions} disabled={loadingMore}>
          {loadingMore ? "Loading more..." : `Load more (${transactions.length} of ${pagination.total})`}
        </Button>
      )}

      {!loading && !pagination.hasMore && pagination.total > pagination.limit && (
        <p className="py-1 text-center text-xs font-semibold text-muted">Showing all {pagination.total} entries</p>
      )}
    </div>
  );
}
