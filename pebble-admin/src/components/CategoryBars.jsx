import { formatMoney } from "../utils/money.js";

/** Explains the limit in words, so colour is never the only clue */
const limitNote = (spent, monthlyLimit) => {
  if (spent > monthlyLimit) return `${formatMoney(spent - monthlyLimit)} over the limit`;
  if (spent >= monthlyLimit * 0.8) return `Only ${formatMoney(monthlyLimit - spent)} left this month`;
  return "";
};

/** Spending per category. A category with a limit also gets a bar. Used on Home and in Reports. */
export default function CategoryBars({ byCategory }) {
  return (
    <ul className="flex flex-col gap-4">
      {byCategory.map(({ categoryId, name, spent, monthlyLimit }) => {
        const note = monthlyLimit ? limitNote(spent, monthlyLimit) : "";
        const width = monthlyLimit ? Math.min(100, (spent / monthlyLimit) * 100) : 0;

        return (
          <li key={categoryId} className="flex flex-col gap-1.5">
            <p className="flex justify-between gap-3 text-[15px]">
              <span className="truncate font-bold">{name}</span>
              <span className="shrink-0">
                <span className="font-extrabold">{formatMoney(spent)}</span>
                {monthlyLimit && <span className="text-muted"> of {formatMoney(monthlyLimit)}</span>}
              </span>
            </p>
            {monthlyLimit && (
              <span className="h-2 overflow-hidden rounded-full bg-stone">
                <span className={`block h-full rounded-full ${note ? "bg-warn" : "bg-river"}`} style={{ width: `${width}%` }} />
              </span>
            )}
            {note && <p className="text-[13px] font-semibold text-warn">{note}</p>}
          </li>
        );
      })}
    </ul>
  );
}
