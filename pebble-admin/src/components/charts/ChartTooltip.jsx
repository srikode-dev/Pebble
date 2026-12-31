import { formatMoney } from "../../utils/money.js";

/** The box that appears when a bar is touched. rows(data) gives [[label, paise], ...] */
export default function ChartTooltip({ active, payload, title, rows }) {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;

  return (
    <div className="rounded-2xl bg-ink px-3.5 py-2.5 text-[13px] text-white">
      <p className="text-[#c3cac6]">{title(data)}</p>
      {rows(data).map(([label, paise]) => (
        <p key={label} className="flex justify-between gap-4">
          <span>{label}</span>
          <span className="font-extrabold">{formatMoney(paise)}</span>
        </p>
      ))}
    </div>
  );
}
