import { Link } from "react-router-dom";
import { currentMonth, lastDayLabel, monthName, shiftMonth } from "../utils/dates.js";
import { resolveAccountLook } from "../utils/looks.js";
import { formatMoney } from "../utils/money.js";

/** How one account got from its opening to its closing balance. The lines always add up. */
export default function Statement({ account, month, kinds = [] }) {
  const { opening, income, movedIn, movedOut, spent, closing } = account.statement;
  const isNow = month === currentMonth();
  const startedThisMonth = account.openingDate.startsWith(month);
  const { label: kindLabel, className: kindBg, hint } = resolveAccountLook(account.type, kinds);

  // The API already sends movedOut and spent as negative amounts
  const lines = [
    [startedThisMonth ? "Starting balance" : `Left from ${monthName(shiftMonth(month, -1))}`, opening],
    ["Income", income],
    ["Moved in", movedIn],
    ["Moved out", movedOut],
    ["Spent", spent],
  ];

  return (
    <section className="surface-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 pb-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="truncate text-lg font-extrabold tracking-tight">
              {account.name} {isNow ? "this month" : `in ${monthName(month)}`}
            </h2>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${kindBg}`}>{kindLabel}</span>
          </div>
          <p className="truncate text-xs text-muted sm:text-[13px]">{account.purpose || hint}</p>
        </div>
        <Link
          to={`/accounts/${account._id}`}
          aria-label={`Edit ${account.name}`}
          className="flex h-9 shrink-0 items-center rounded-full bg-mist px-3.5 text-sm font-bold text-river transition-colors hover:bg-stone/70"
        >
          Edit
        </Link>
      </div>
      <dl className="divide-y divide-mist">
        {lines.map(([label, amount], index) => {
          const isPlus = index > 0 && amount > 0;
          return (
            <div key={label} className="flex justify-between gap-3 py-1.5 text-sm sm:text-[15px]">
              <dt className="text-muted">{label}</dt>
              <dd className={`money-num font-bold ${isPlus ? "text-income" : ""}`}>
                {isPlus && "+"}
                {formatMoney(amount)}
              </dd>
            </div>
          );
        })}
        <div className="flex justify-between gap-3 pt-2.5 text-base font-extrabold sm:text-lg">
          <dt>{isNow ? "Balance now" : "Balance at the end"}</dt>
          <dd className="money-num">{formatMoney(closing)}</dd>
        </div>
      </dl>
      <p className="pt-2 text-xs text-muted sm:text-[13px]">
        {isNow
          ? `Whatever is left on ${lastDayLabel(month)} carries into ${monthName(shiftMonth(month, 1))}.`
          : `This carried into ${monthName(shiftMonth(month, 1))}.`}
      </p>
    </section>
  );
}
