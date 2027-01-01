import { categoryLook } from "../utils/looks.js";
import { formatMoney } from "../utils/money.js";

/** Explains the limit in words, so colour is never the only clue */
const limitNote = (spent, monthlyLimit, isPast) => {
  const left = monthlyLimit - spent;
  if (left < 0) return `${formatMoney(-left)} over the limit`;
  if (left === 0) return "Limit reached";
  if (spent >= monthlyLimit * 0.8) return isPast ? `Only ${formatMoney(left)} was left` : `Only ${formatMoney(left)} left this month`;
  return "";
};

function CategoryIcon({ icon }) {
  const { Icon, className } = categoryLook(icon);
  return (
    <span className={`pebble flex size-11 shrink-0 items-center justify-center ${className}`}>
      <Icon className="size-[22px]" aria-hidden="true" />
    </span>
  );
}

/** Spending per category. A category with a limit also gets a bar. Used on Home and in Reports. */
export default function CategoryBars({ byCategory, showIcons = false, isPast = false }) {
  return (
    <ul className="flex flex-col gap-4">
      {byCategory.map(({ categoryId, name, icon, spent, monthlyLimit }) => {
        const note = monthlyLimit ? limitNote(spent, monthlyLimit, isPast) : "";
        const width = monthlyLimit ? Math.min(100, (spent / monthlyLimit) * 100) : 0;

        return (
          <li key={categoryId} className="flex items-center gap-3">
            {showIcons && <CategoryIcon icon={icon} />}
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="flex justify-between gap-3 text-[15px]">
                <span className="truncate font-bold">{name}</span>
                <span className="money-num shrink-0">
                  <span className="font-extrabold">{formatMoney(spent)}</span>
                  {monthlyLimit && <span className="text-[13px] text-muted"> of {formatMoney(monthlyLimit)}</span>}
                </span>
              </p>
              {monthlyLimit && (
                <span className="h-2.5 overflow-hidden rounded-full bg-mist">
                  <span
                    className={`block h-full rounded-full transition-all duration-300 ${note ? "bg-warn" : "bg-river"}`}
                    style={{ width: `${width}%` }}
                  />
                </span>
              )}
              {note && (
                <p className="inline-flex w-fit rounded-full bg-warn/10 px-2.5 py-0.5 text-xs font-bold text-warn">
                  {note}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
