import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { currentMonth, dayAndMonth, today } from "../../utils/dates.js";
import { formatMoney, formatShort } from "../../utils/money.js";
import ChartTable from "./ChartTable.jsx";
import ChartTooltip from "./ChartTooltip.jsx";

/** Cumulative spending curve through the month, compared with monthly income when present */
export default function PaceChart({ byDay, income, month }) {
  const cutoff = month === currentMonth() ? today() : byDay.at(-1)?.date;
  let running = 0;
  const data = byDay
    .filter((day) => day.date <= cutoff)
    .map((day) => {
      running += day.spent;
      return {
        date: day.date,
        dayNum: Number(day.date.slice(8)),
        dailySpent: day.spent,
        cumulative: running,
        rupees: running / 100,
      };
    });

  if (data.length === 0) return null;
  const incomeRupees = income > 0 ? income / 100 : null;

  return (
    <section className="surface-card min-w-0 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold tracking-tight">Spending pace</h2>
        {income > 0 && (
          <span className="money-num rounded-full bg-mist px-2.5 py-0.5 text-xs font-bold text-muted">
            Income: {formatMoney(income)}
          </span>
        )}
      </div>
      <div className="h-40 pt-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="pebblePace" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-river)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--color-river)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <YAxis
              hide
              domain={[0, incomeRupees ? Math.max(incomeRupees, data.at(-1).rupees) * 1.05 : "dataMax"]}
            />
            <XAxis
              dataKey="dayNum"
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
              tick={{ fontSize: 12, fill: "var(--color-muted)" }}
            />
            <Tooltip
              isAnimationActive={false}
              content={
                <ChartTooltip
                  title={({ date }) => dayAndMonth(date)}
                  rows={({ cumulative, dailySpent }) => [
                    ["Total so far", cumulative],
                    ["That day", dailySpent],
                  ]}
                />
              }
            />
            {incomeRupees && (
              <ReferenceLine
                y={incomeRupees}
                stroke="var(--color-tide)"
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
            )}
            <Area
              type="monotone"
              dataKey="rupees"
              stroke="var(--color-river)"
              strokeWidth={2.5}
              fill="url(#pebblePace)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="pt-2 text-[13px] text-muted">
        Cumulative total up to {dayAndMonth(data.at(-1).date)}: <strong className="money-num text-ink">{formatShort(running)}</strong>
        {income > 0 && " · dashed line shows your income"}
      </p>
      <ChartTable
        heads={["Day", "Total so far"]}
        rows={data.filter(({ dailySpent }, i) => dailySpent > 0 || i === data.length - 1).map(({ date, cumulative }) => [dayAndMonth(date), cumulative])}
      />
    </section>
  );
}
