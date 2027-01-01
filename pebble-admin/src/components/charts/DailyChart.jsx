import { Bar, BarChart, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import { dayAndMonth } from "../../utils/dates.js";
import { formatMoney } from "../../utils/money.js";
import ChartTable from "./ChartTable.jsx";
import ChartTooltip from "./ChartTooltip.jsx";

/** One bar per day. The highest day is dark, days without spending are a small grey mark. */
export default function DailyChart({ byDay }) {
  const highest = byDay.reduce((best, day) => (day.spent > best.spent ? day : best));
  const colorOf = (day) => {
    if (day.spent === 0) return "var(--color-stone)";
    return day === highest ? "var(--color-river)" : "var(--color-tide)";
  };
  const data = byDay.map((day) => ({ ...day, rupees: day.spent / 100, fill: colorOf(day) }));

  return (
    <section className="surface-card min-w-0 p-5">
      <h2 className="text-lg font-extrabold tracking-tight">Spend per day</h2>
      <div className="h-36 pt-3">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barCategoryGap={2} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <YAxis hide domain={[0, "dataMax"]} />
            <Tooltip
              isAnimationActive={false}
              cursor={{ fill: "var(--color-mist)" }}
              content={<ChartTooltip title={({ date }) => dayAndMonth(date)} rows={({ spent }) => [["Spent", spent]]} />}
            />
            <Bar dataKey="rupees" minPointSize={4} maxBarSize={20} radius={[5, 5, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="flex flex-wrap items-center justify-between gap-2 pt-2.5 text-[13px] text-muted">
        <span>{dayAndMonth(byDay[0].date)}</span>
        <span className="money-num rounded-full bg-river/8 px-2.5 py-0.5 font-bold text-river">
          Highest: {formatMoney(highest.spent)} on {dayAndMonth(highest.date)}
        </span>
        <span>{byDay.length}</span>
      </p>
      <ChartTable heads={["Day", "Spent"]} rows={byDay.filter(({ spent }) => spent > 0).map(({ date, spent }) => [dayAndMonth(date), spent])} />
    </section>
  );
}
