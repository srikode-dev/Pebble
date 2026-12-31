import { useEffect } from "react";
import CategoryBars from "../components/CategoryBars.jsx";
import DailyChart from "../components/charts/DailyChart.jsx";
import TrendChart from "../components/charts/TrendChart.jsx";
import MonthPicker from "../components/MonthPicker.jsx";
import useReportStore from "../store/reportStore.js";
import { currentMonth, lastDayLabel, monthName } from "../utils/dates.js";
import { formatMoney, formatRounded } from "../utils/money.js";
import { sizeFor } from "../utils/sizeFor.js";
import useMonth from "../utils/useMonth.js";

function SpentCard({ spent, income, title }) {
  const text = formatMoney(spent);
  const share = income > 0 ? Math.round((spent / income) * 100) : null; // no income yet: nothing to compare with

  return (
    <section className="flex flex-col gap-2 rounded-[32px] bg-river px-[22px] py-5 text-white">
      <h2 className="font-semibold">{title}</h2>
      <p className={`${sizeFor(text, ["text-[56px]", "text-5xl", "text-[42px]", "text-[34px]"])} leading-none font-extrabold tracking-tighter`}>{text}</p>
      {share !== null && (
        <>
          <span className="mt-1 h-3 overflow-hidden rounded-full bg-black/25">
            <span className="block h-full rounded-full bg-white" style={{ width: `${Math.min(share, 100)}%` }} />
          </span>
          <p className="text-[15px]">{share}% of your {formatMoney(income)} income</p>
        </>
      )}
    </section>
  );
}

function SmallCard({ label, amount, color }) {
  return (
    <div className={`min-w-0 flex-1 rounded-3xl px-4 py-3.5 ${color}`}>
      <p className="text-[13px] font-semibold">{label}</p>
      <p className="text-[22px] font-extrabold tracking-tight">{amount}</p>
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
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold tracking-tight">Reports</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </header>

      {error && <p role="alert" className="font-semibold text-warn">{error}</p>}
      {!report && !error && <p className="py-4 text-muted">Loading...</p>}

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
              </>
            ) : (
              <p className="rounded-[28px] bg-white p-5 text-muted">No spending in {monthName(month)}{isNow ? " yet" : ""}. Your charts appear here after the first expense.</p>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            {report.byCategory.length > 0 && (
              <section className="flex flex-col gap-4 rounded-[28px] bg-white p-5">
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
