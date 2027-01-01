import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatMoney } from "../../utils/money.js";
import ChartTable from "./ChartTable.jsx";
import ChartTooltip from "./ChartTooltip.jsx";

const SLICE_COLORS = ["#1d5652", "#6a9a94", "#e0a94f", "#b4400f", "#4b3f83", "#2c5633", "#88948e"];

/** Spending share across categories as a donut chart */
export default function CategoryChart({ byCategory, totalSpent }) {
  const items = byCategory.filter((item) => item.spent > 0);
  if (items.length === 0 || totalSpent <= 0) return null;

  const data = items.map((item, index) => ({
    ...item,
    rupees: item.spent / 100,
    share: Math.round((item.spent / totalSpent) * 100),
    color: SLICE_COLORS[index % SLICE_COLORS.length],
  }));

  return (
    <section className="surface-card min-w-0 p-5">
      <h2 className="text-lg font-extrabold tracking-tight">Spending mix</h2>
      <div className="mt-3 grid items-center gap-4 sm:grid-cols-[160px_1fr]">
        <div className="relative mx-auto size-40">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="rupees"
                nameKey="name"
                innerRadius={48}
                outerRadius={72}
                paddingAngle={2}
                strokeWidth={0}
                isAnimationActive={false}
              >
                {data.map((entry) => (
                  <Cell key={entry.categoryId} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                isAnimationActive={false}
                content={
                  <ChartTooltip
                    title={({ name, share }) => `${name} (${share}%)`}
                    rows={({ spent }) => [["Spent", spent]]}
                  />
                }
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-semibold text-muted">Top share</span>
            <span className="money-num text-xl font-extrabold">{data[0].share}%</span>
          </div>
        </div>

        <ul className="flex min-w-0 flex-col gap-2">
          {data.slice(0, 5).map(({ categoryId, name, color, share, spent }) => (
            <li key={categoryId} className="flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: color }} aria-hidden="true" />
                <span className="truncate font-bold">{name}</span>
              </span>
              <span className="money-num shrink-0 text-xs text-muted">
                <strong className="font-extrabold text-ink">{share}%</strong> · {formatMoney(spent)}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <ChartTable heads={["Category", "Spent"]} rows={data.map(({ name, spent }) => [name, spent])} />
    </section>
  );
}
