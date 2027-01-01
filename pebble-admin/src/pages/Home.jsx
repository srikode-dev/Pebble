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

  const { accounts, report, safeToSpend, todayEntries } = dashboard;
  const spendText = formatRounded(safeToSpend.amount);
  const defaultAccount = accounts.find((account) => account.id === user.defaultAccountId);
  const defaultKind = defaultAccount ? resolveAccountLook(defaultAccount.type, kinds).label : "";

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <h1 className="flex items-center gap-2.5 text-[26px] font-extrabold tracking-tight">
          <PebbleLogo className="size-9 lg:hidden" /> {monthName(report.month)}
        </h1>
        <Link
          to="/settings"
          aria-label="Settings"
          className="pebble flex size-11 items-center justify-center border border-ink/[0.06] bg-white font-extrabold shadow-[0_2px_8px_rgba(30,38,36,0.06)] transition-transform duration-150 hover:scale-105 active:scale-95"
        >
          {user.name[0].toUpperCase()}
        </Link>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="flex min-w-0 flex-col gap-4">
          <section className="hero-card flex flex-col gap-2.5 rounded-[32px] px-[22px] py-5.5 text-white">
            <div className="flex items-center justify-between gap-2">
              <h2 className="min-w-0 truncate text-[15px] font-semibold text-white/90">
                You can spend today
                {defaultAccount && <span className="ml-1.5 text-xs font-medium text-[#c9dad6]">· {defaultAccount.name} ({defaultKind})</span>}
              </h2>
              <p className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-[#d7e5e2]">{shortDate(dashboard.today)}</p>
            </div>
            <p className={`money-num ${sizeFor(spendText, ["text-[66px]", "text-[54px]", "text-[46px]", "text-[38px]"])} leading-none font-extrabold tracking-tighter`}>
              {spendText}
            </p>
            <MonthPebbles byDay={report.byDay} />
            <p className="flex flex-wrap justify-between gap-x-3 pt-0.5 text-[13px] font-semibold">
              <span className="money-num">{formatMoney(report.spent)} spent so far</span>
              <span className="text-[#c9dad6]">Bigger pebble, bigger day</span>
            </p>
          </section>

          <section aria-label="Accounts" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {accounts.map(({ id, name, type, purpose, balance }) => {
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
