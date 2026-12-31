import { useEffect } from "react";
import { Link } from "react-router-dom";
import CategoryBars from "../components/CategoryBars.jsx";
import EntryRow from "../components/EntryRow.jsx";
import MonthPebbles from "../components/MonthPebbles.jsx";
import PebbleLogo from "../components/ui/PebbleLogo.jsx";
import useAuthStore from "../store/authStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useReportStore from "../store/reportStore.js";
import { monthName, shortDate } from "../utils/dates.js";
import { accountLook } from "../utils/looks.js";
import { formatMoney, formatRounded } from "../utils/money.js";

// Longer amounts get a smaller size, so even crores stay inside their card on a small phone
const sizeFor = (text, [normal, lakh, tenLakh, crore]) => {
  if (text.length <= 7) return normal; // up to ₹99,999
  if (text.length <= 9) return lakh;
  if (text.length <= 11) return tenLakh;
  return crore;
};

export default function Home() {
  const { user } = useAuthStore();
  const { dashboard, error, fetchDashboard } = useReportStore();
  const { categories, fetchCategories } = useCategoryStore();

  useEffect(() => {
    fetchDashboard();
    fetchCategories();
  }, [fetchDashboard, fetchCategories]);

  if (error) return <p role="alert" className="text-warn">{error}</p>;
  if (!dashboard) return <p className="text-muted">Loading...</p>;

  const { accounts, report, safeToSpend, todayEntries } = dashboard;
  const spendText = formatRounded(safeToSpend.amount);

  return (
    <div className="flex flex-col gap-3.5">
      <header className="flex items-center justify-between">
        <h1 className="flex items-center gap-2.5 text-[26px] font-extrabold tracking-tight">
          <PebbleLogo className="size-9 lg:hidden" /> {monthName(report.month)}
        </h1>
        <Link to="/settings" aria-label="Settings" className="pebble flex size-11 items-center justify-center bg-white font-extrabold">
          {user.name[0].toUpperCase()}
        </Link>
      </header>

      <div className="grid items-start gap-3.5 lg:grid-cols-[3fr_2fr]">
        <div className="flex min-w-0 flex-col gap-3.5">
          <section className="flex flex-col gap-2 rounded-[32px] bg-river px-[22px] py-5 text-white">
            <div className="flex justify-between gap-3">
              <h2 className="font-semibold">You can spend today</h2>
              <p className="text-[#c9dad6]">{shortDate(dashboard.today)}</p>
            </div>
            <p className={`${sizeFor(spendText, ["text-[66px]", "text-[54px]", "text-[46px]", "text-[38px]"])} leading-none font-extrabold tracking-tighter`}>{spendText}</p>
            <MonthPebbles byDay={report.byDay} />
            <p className="flex flex-wrap justify-between gap-x-3 text-[13px] font-semibold">
              <span>{formatMoney(report.spent)} spent so far</span>
              <span className="text-[#c9dad6]">Bigger pebble, bigger day</span>
            </p>
          </section>

          <section aria-label="Accounts" className="grid grid-cols-3 gap-2.5">
            {accounts.map(({ id, name, type, balance }) => {
              const { Icon, className } = accountLook(type);
              const balanceText = formatRounded(balance); // the Accounts page shows the paise
              return (
                <Link key={id} to="/accounts" className={`flex min-w-0 flex-col gap-3.5 rounded-3xl p-3.5 ${className}`}>
                  <Icon className="size-[22px]" aria-hidden="true" />
                  <span className="flex flex-col">
                    <span className="truncate text-[13px] font-semibold">{name}</span>
                    <span className={`${sizeFor(balanceText, ["text-[17px]", "text-sm", "text-xs", "text-[10px]"])} leading-6 font-extrabold tracking-tight lg:text-xl`}>{balanceText}</span>
                  </span>
                </Link>
              );
            })}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-3.5">
          <section className="rounded-[28px] bg-white px-[18px] pt-3.5 pb-1">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold tracking-tight">Today</h2>
              <Link to="/history" className="py-2 text-sm font-bold text-river">See all</Link>
            </div>
            {todayEntries.length === 0 && <p className="pb-4 text-muted">Nothing added today. Tap + to add your first entry.</p>}
            {todayEntries.map((entry) => (
              <EntryRow key={entry._id} entry={entry} accounts={accounts} categories={categories} />
            ))}
          </section>

          {/* Only on a computer. On a phone this is in Reports. */}
          {report.byCategory.length > 0 && (
            <section className="hidden flex-col gap-4 rounded-[28px] bg-white p-[18px] lg:flex">
              <h2 className="text-lg font-extrabold tracking-tight">Where it went</h2>
              <CategoryBars byCategory={report.byCategory} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
