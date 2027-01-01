import { useEffect } from "react";
import CategoryBars from "../components/CategoryBars.jsx";
import CategoryChart from "../components/charts/CategoryChart.jsx";
import DailyChart from "../components/charts/DailyChart.jsx";
import PaceChart from "../components/charts/PaceChart.jsx";
import TrendChart from "../components/charts/TrendChart.jsx";
import MonthPicker from "../components/MonthPicker.jsx";
import { SkeletonBlock } from "../components/ui/Skeleton.jsx";
import useReportStore from "../store/reportStore.js";
import { currentMonth, lastDayLabel, monthName } from "../utils/dates.js";
import { formatMoney, formatRounded } from "../utils/money.js";
import { sizeFor } from "../utils/sizeFor.js";
import useMonth from "../utils/useMonth.js";

function SpentCard({ spent, income, title }) {
  const text = formatMoney(spent);
  const share = income > 0 ? Math.round((spent / income) * 100) : null; // no income yet: nothing to compare with

  return (
    <section className="hero-card flex flex-col gap-2.5 rounded-[32px] px-[22px] py-5.5 text-white">
      <h2 className="text-[15px] font-semibold text-white/90">{title}</h2>
      <p className={`money-num ${sizeFor(text, ["text-[56px]", "text-5xl", "text-[42px]", "text-[34px]"])} leading-none font-extrabold tracking-tighter`}>
        {text}
      </p>
      {share !== null && (
        <>
          <span className="mt-1 h-2.5 overflow-hidden rounded-full bg-black/25">
            <span className="block h-full rounded-full bg-white transition-all duration-300" style={{ width: `${Math.min(share, 100)}%` }} />
          </span>
          <p className="money-num text-[14px] text-white/90">{share}% of your {formatMoney(income)} income</p>
        </>
      )}
    </section>
  );
}

function SmallCard({ label, amount, color }) {
  return (
    <div className={`min-w-0 flex-1 rounded-3xl border border-ink/[0.06] px-4 py-3.5 shadow-[0_2px_10px_rgba(30,38,36,0.04)] ${color}`}>
      <p className="text-[13px] font-semibold text-ink/75">{label}</p>
      <p className="money-num text-[22px] font-extrabold tracking-tight">{amount}</p>
    </div>
  );
}

/** A guess shouldn't look exact: ₹21,921 becomes ₹21,900 */
const roundGuess = (paise) => (paise < 100000 ? paise : Math.round(paise / 10000) * 10000);

/** The second small card looks ahead in this month, and looks back in an older one */
const secondCard = ({ month, income, notSpent, expectedByMonthEnd }) => {
  if (month === currentMonth()) return { label: `By ${lastDayLabel(month)}, about`, amount: formatRounded(roundGuess(expectedByMonthEnd)) };
  if (income === 0) return null;
  return { label: notSpent < 0 ? "More than your income" : "Not spent", amount: formatRounded(Math.abs(notSpent)) };
};

export default function Reports() {
  const [month, setMonth] = useMonth();
  const { monthly, error, fetchMonthly } = useReportStore();

  useEffect(() => {
    fetchMonthly(month);
  }, [month, fetchMonthly]);

  // Never show another month's numbers under this month's name
  const isLoaded = monthly?.report.month === month;
  const report = isLoaded ? monthly.report : null;
  const isNow = month === currentMonth();
  const second = report && secondCard(report);

  return (
    <div className="flex flex-col gap-3">
      <header className="flex items-center justify-between gap-2.5">
        <h1 className="text-[26px] font-extrabold tracking-tight sm:text-[28px]">Reports</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </header>

      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
      {!report && !error && (
        <div className="grid gap-3 lg:grid-cols-2" aria-busy="true" aria-label="Loading">
          <SkeletonBlock className="h-44" />
          <SkeletonBlock className="h-64" />
        </div>
      )}

      {report && (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-3">
            <SpentCard spent={report.spent} income={report.income} title={isNow ? "Spent so far" : `Spent in ${monthName(month)}`} />
            {report.spent > 0 ? (
              <>
                <div className="flex gap-2.5">
                  <SmallCard label="Average per day" amount={formatRounded(report.averagePerDay)} color="bg-moss" />
                  {second && <SmallCard {...second} color="bg-sand" />}
                </div>
                <DailyChart byDay={report.byDay} />
                <PaceChart byDay={report.byDay} income={report.income} month={month} />
              </>
            ) : (
              <p className="surface-card p-6 text-muted">
                No spending in {monthName(month)}{isNow ? " yet" : ""}. Your charts appear here after the first expense.
              </p>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-3.5">
            {report.spent > 0 && <CategoryChart byCategory={report.byCategory} totalSpent={report.spent} />}
            {report.byCategory.length > 0 && (
              <section className="surface-card flex flex-col gap-4 p-5">
                <h2 className="text-lg font-extrabold tracking-tight">Where it went</h2>
                <CategoryBars byCategory={report.byCategory} showIcons isPast={!isNow} />
              </section>
            )}
            {monthly.trend.some(({ income, spent }) => income + spent > 0) && <TrendChart trend={monthly.trend} />}
          </div>
        </div>
      )}
    </div>
  );
}
