import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { currentMonth, monthAndYear, monthName, shortMonth } from "../../utils/dates.js";
import { formatShort } from "../../utils/money.js";
import ChartTable from "./ChartTable.jsx";
import ChartTooltip from "./ChartTooltip.jsx";

/** The month, with what was spent under it */
function MonthTick({ x, y, payload, trend }) {
  const { month, spent } = trend[payload.index];
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={13}>
      <tspan x={x} dy={12} fill="var(--color-muted)">{shortMonth(month)}</tspan>
      <tspan x={x} dy={18} fill="var(--color-ink)" fontWeight={800}>{formatShort(spent)}</tspan>
    </text>
  );
}

function LegendItem({ color, children }) {
  return (
    <li className="flex items-center gap-1.5 font-semibold">
      <span className={`size-2.5 rounded-full ${color}`} /> {children}
    </li>
  );
}

/** Income next to spending for 6 months. trend: [{ month, income, spent }], oldest first */
export default function TrendChart({ trend }) {
  const lastMonth = trend.at(-1).month;
  const data = trend.map((item) => ({ ...item, incomeRupees: item.income / 100, spentRupees: item.spent / 100 }));

  return (
    <section className="surface-card min-w-0 p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="text-lg font-extrabold tracking-tight">{lastMonth === currentMonth() ? "Last 6 months" : `6 months to ${monthName(lastMonth)}`}</h2>
        <ul className="flex gap-3 text-[13px] text-muted">
          <LegendItem color="bg-tide">Income</LegendItem>
          <LegendItem color="bg-river">Spent</LegendItem>
        </ul>
      </div>
      <div className="h-44 pt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={3} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <YAxis hide domain={[0, "dataMax"]} />
            <XAxis dataKey="month" axisLine={false} tickLine={false} interval={0} height={40} tick={<MonthTick trend={trend} />} />
            <Tooltip
              isAnimationActive={false}
              cursor={{ fill: "var(--color-mist)" }}
              content={<ChartTooltip title={({ month }) => monthAndYear(month)} rows={({ income, spent }) => [["Income", income], ["Spent", spent]]} />}
            />
            <Bar dataKey="incomeRupees" fill="var(--color-tide)" maxBarSize={16} radius={[5, 5, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="spentRupees" fill="var(--color-river)" maxBarSize={16} radius={[5, 5, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="pt-2 text-[13px] text-muted">Amounts are what you spent.</p>
      <ChartTable heads={["Month", "Income", "Spent"]} rows={trend.map(({ month, income, spent }) => [monthAndYear(month), income, spent])} />
    </section>
  );
}
