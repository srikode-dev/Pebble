import { Link } from "react-router-dom";
import { currentMonth, lastDayLabel, monthName, shiftMonth } from "../utils/dates.js";
import { formatMoney } from "../utils/money.js";

/** How one account got from its opening to its closing balance. The lines always add up. */
export default function Statement({ account, month }) {
  const { opening, income, movedIn, movedOut, spent, closing } = account.statement;
  const isNow = month === currentMonth();
  const startedThisMonth = account.openingDate.startsWith(month);

  // The API already sends movedOut and spent as negative amounts
  const lines = [
    [startedThisMonth ? "Starting balance" : `Left from ${monthName(shiftMonth(month, -1))}`, opening],
    ["Income", income],
    ["Moved in", movedIn],
    ["Moved out", movedOut],
    ["Spent", spent],
  ];

  return (
    <section className="rounded-[28px] bg-white p-5">
      <div className="flex items-center justify-between gap-3 pb-1">
        <h2 className="truncate text-lg font-extrabold tracking-tight">{account.name} {isNow ? "this month" : `in ${monthName(month)}`}</h2>
        <Link to={`/accounts/${account._id}`} aria-label={`Edit ${account.name}`} className="flex h-11 shrink-0 items-center px-1 font-bold text-river">Edit</Link>
      </div>
      <dl>
        {lines.map(([label, amount], index) => {
          const isPlus = index > 0 && amount > 0;
          return (
            <div key={label} className="flex justify-between gap-3 py-1">
              <dt className="text-muted">{label}</dt>
              <dd className={`font-bold ${isPlus ? "text-income" : ""}`}>{isPlus && "+"}{formatMoney(amount)}</dd>
            </div>
          );
        })}
        <div className="mt-2 flex justify-between gap-3 border-t border-stone pt-3 text-lg font-extrabold">
          <dt>{isNow ? "Balance now" : "Balance at the end"}</dt>
          <dd>{formatMoney(closing)}</dd>
        </div>
      </dl>
      <p className="pt-2 text-[13px] text-muted">
        {isNow
          ? `Whatever is left on ${lastDayLabel(month)} carries into ${monthName(shiftMonth(month, 1))}.`
          : `This carried into ${monthName(shiftMonth(month, 1))}.`}
      </p>
    </section>
  );
}
