import { ChevronRight, CreditCard } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import CategoryBars from "../components/CategoryBars.jsx";
import EntryRow from "../components/EntryRow.jsx";
import MonthPebbles from "../components/MonthPebbles.jsx";
import PebbleLogo from "../components/ui/PebbleLogo.jsx";
import { PageSkeleton } from "../components/ui/Skeleton.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import useAuthStore from "../store/authStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useReportStore from "../store/reportStore.js";
import { monthName, shortDate } from "../utils/dates.js";
import { resolveAccountLook } from "../utils/looks.js";
import { formatMoney, formatRounded } from "../utils/money.js";
import { sizeFor } from "../utils/sizeFor.js";

const DEFAULT_DAILY_BUDGET = 10000; // ₹100 in paise

const dailyBudgetState = (spent, budget) => {
  const ratio = budget > 0 ? spent / budget : 0;
  const left = budget - spent;
  const budgetText = formatMoney(budget);

  if (spent > budget) {
    return {
      cardClass: "hero-over",
      barClass: "bg-[#ffb4a8]",
      pillClass: "bg-white/15 text-[#ffd9d3]",
      statusText: `Over ${budgetText} limit by ${formatMoney(-left)}`,
      width: 100,
    };
  }
  if (ratio >= 0.8) {
    return {
      cardClass: "hero-close",
      barClass: "bg-[#f7d06b]",
      pillClass: "bg-white/15 text-[#fde7ae]",
      statusText: left === 0 ? `At ${budgetText} limit` : `Close · ${formatMoney(left)} left of ${budgetText}`,
      width: Math.min(100, ratio * 100),
    };
  }
  return {
    cardClass: "hero-safe",
    barClass: "bg-[#7de0b6]",
    pillClass: "bg-white/15 text-[#c7f6df]",
    statusText: `Safe · ${formatMoney(left)} left of ${budgetText}`,
    width: Math.min(100, ratio * 100),
  };
};

export default function Home() {
  const { user, refreshUser } = useAuthStore();
  const { dashboard, error, fetchDashboard } = useReportStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { kinds, fetchKinds } = useAccountKindStore();

  useEffect(() => {
    fetchDashboard();
    fetchCategories();
    if (kinds.length === 0) fetchKinds();
  }, [fetchDashboard, fetchCategories, kinds.length, fetchKinds]);

  // If accounts were wiped in the DB while this browser kept an old session, sync user so ProtectedRoute opens /setup
  useEffect(() => {
    if (dashboard && dashboard.accounts.length === 0) refreshUser().catch(() => {});
  }, [dashboard, refreshUser]);

  if (error) return <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>;
  if (!dashboard) return <PageSkeleton />;

  const { accounts, report, todayEntries } = dashboard;
  const cashAccounts = accounts.filter((account) => !account.isCredit);
  const credit = dashboard.creditUsage;
  const creditHigh = Boolean(credit?.limit && credit.used >= credit.limit * 0.8);
  const spentToday =
    dashboard.spentToday ??
    todayEntries.filter((entry) => entry.type === "expense").reduce((total, entry) => total + entry.amount, 0);
  const dailyBudget = dashboard.dailyBudget ?? user.dailyBudget ?? DEFAULT_DAILY_BUDGET;
  const spentText = formatMoney(spentToday);
  const budgetUI = dailyBudgetState(spentToday, dailyBudget);

  return (
    <div className="flex flex-col gap-3 lg:gap-4">
      <header className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-[24px] font-extrabold tracking-tight sm:text-[26px]">
          <PebbleLogo className="size-8 lg:hidden" /> {monthName(report.month)}
        </h1>
        <Link
          to="/settings"
          aria-label="Settings"
          className="pebble flex size-10.5 items-center justify-center border border-ink/[0.06] bg-white font-extrabold shadow-[0_2px_8px_rgba(30,38,36,0.06)] transition-transform duration-150 hover:scale-105 active:scale-95"
        >
          {user.name[0].toUpperCase()}
        </Link>
      </header>

      <div className="grid items-start gap-3 lg:grid-cols-[3fr_2fr] lg:gap-4">
        <div className="flex min-w-0 flex-col gap-3 lg:gap-4">
          <section className={`${budgetUI.cardClass} flex flex-col gap-2.5 rounded-[28px] px-5 py-4.5 text-white transition-colors duration-300 sm:rounded-[32px] sm:px-[22px] sm:py-5.5`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-white/90">Spent today</h2>
              <p className="shrink-0 rounded-full bg-white/12 px-2.5 py-0.5 text-xs font-semibold text-white/90">
                {shortDate(dashboard.today)}
              </p>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2">
              <p className={`money-num ${sizeFor(spentText, ["text-[64px]", "text-[52px]", "text-[44px]", "text-[36px]"])} leading-none font-extrabold tracking-tighter`}>
                {spentText}
              </p>
              <span className={`money-num rounded-full px-3 py-1 text-xs font-bold ${budgetUI.pillClass}`}>
                {budgetUI.statusText}
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-black/25">
              <div
                className={`h-full rounded-full transition-all duration-300 ${budgetUI.barClass}`}
                style={{ width: `${budgetUI.width}%` }}
              />
            </div>

            <MonthPebbles byDay={report.byDay} />
            <p className="flex flex-wrap justify-between gap-x-3 text-[13px] font-semibold">
              <span className="money-num">{formatMoney(report.spent)} spent this month</span>
              <span className="text-white/75">Daily budget {formatMoney(dailyBudget)}</span>
            </p>
          </section>

          {credit?.count > 0 && (
            <Link
              to="/accounts"
              state={{ accountId: credit.cards?.[0]?.id }}
              className="surface-card flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="pebble flex size-7 shrink-0 items-center justify-center bg-blush text-ink">
                  <CreditCard className="size-3.5" aria-hidden="true" />
                </span>
                <span className="truncate text-[13px] font-bold text-ink">
                  {credit.count === 1 ? `Credit · ${credit.cards[0].name}` : `Credit usage (${credit.count} cards)`}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <span className={`money-num text-sm font-extrabold ${creditHigh ? "text-warn" : "text-ink"}`}>
                  {formatMoney(credit.used)}
                </span>
                <span className="money-num text-xs font-semibold text-muted">
                  {credit.limit != null ? `of ${formatMoney(credit.limit)}` : "used"}
                </span>
                <ChevronRight className="size-4 text-muted" aria-hidden="true" />
              </span>
            </Link>
          )}

          <section aria-label="Accounts" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {cashAccounts.map(({ id, name, type, purpose, balance }) => {
              const { Icon, className, label } = resolveAccountLook(type, kinds);
              const balanceText = formatRounded(balance); // the Accounts page shows the paise
              return (
                <Link
                  key={id}
                  to="/accounts"
                  className={`flex min-w-0 flex-col gap-2.5 rounded-3xl border border-ink/[0.06] p-3.5 shadow-[0_2px_10px_rgba(30,38,36,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] ${className}`}
                >
                  <span className="flex items-center justify-between gap-1.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white/65">
                      <Icon className="size-[18px]" aria-hidden="true" />
                    </span>
                    <span className="truncate rounded-full bg-white/60 px-2 py-0.5 text-[11px] font-bold text-ink/80">
                      {label}
                    </span>
                  </span>
                  <span className="flex flex-col">
                    <span className="truncate text-[13px] font-bold text-ink/90">{name}</span>
                    {purpose && <span className="truncate text-[11px] font-medium text-ink/65">{purpose}</span>}
                    <span className={`money-num ${sizeFor(balanceText, ["text-[17px]", "text-sm", "text-xs", "text-[10px]"])} leading-6 font-extrabold tracking-tight lg:text-xl`}>
                      {balanceText}
                    </span>
                  </span>
                </Link>
              );
            })}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <section className="surface-card px-5 pt-4 pb-2">
            <div className="flex items-center justify-between pb-1">
              <h2 className="text-lg font-extrabold tracking-tight">Today</h2>
              <Link to="/history" className="rounded-full px-2.5 py-1.5 text-sm font-bold text-river transition-colors hover:bg-mist">
                See all
              </Link>
            </div>
            {todayEntries.length === 0 && <p className="pb-4 text-sm text-muted">Nothing added today. Tap + to add your first entry.</p>}
            <div className="divide-y divide-mist">
              {todayEntries.map((entry) => (
                <EntryRow key={entry._id} entry={entry} accounts={accounts} categories={categories} />
              ))}
            </div>
          </section>

          {/* Only on a computer. On a phone this is in Reports. */}
          {report.byCategory.length > 0 && (
            <section className="surface-card hidden flex-col gap-4 p-5 lg:flex">
              <h2 className="text-lg font-extrabold tracking-tight">Where it went</h2>
              <CategoryBars byCategory={report.byCategory} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
