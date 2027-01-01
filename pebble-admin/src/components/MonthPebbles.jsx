import { dayAndMonth, today } from "../utils/dates.js";
import { formatMoney } from "../utils/money.js";

/** One pebble per day. More spending makes a bigger pebble. byDay: [{ date, spent }] */
export default function MonthPebbles({ byDay }) {
  const highest = Math.max(...byDay.map((day) => day.spent), 1);
  const biggestDay = byDay.find((day) => day.spent === highest);

  const pebbleStyle = ({ date, spent }) => {
    const isFuture = date > today();
    // The square root keeps one huge day from making all the others look tiny
    const size = isFuture ? 6 : 7 + Math.sqrt(spent / highest) * 12;
    const color = isFuture ? "#3F736F" : date === today() ? "#F2C879" : "#DCE8E5";
    return { width: size, height: size * 0.9, background: color };
  };

  const label = biggestDay
    ? `Spending per day this month. Highest: ${formatMoney(biggestDay.spent)} on day ${Number(biggestDay.date.slice(8))}.`
    : "No spending this month yet.";

  return (
    <div role="img" aria-label={label} className="grid grid-cols-16 gap-y-1 py-1">
      {byDay.map((day) => {
        const isToday = day.date === today();
        return (
          <span
            key={day.date}
            title={`${dayAndMonth(day.date)}: ${formatMoney(day.spent)}`}
            className="flex h-5 items-center justify-center"
          >
            <span
              className={`pebble transition-transform duration-150 ${isToday ? "ring-2 ring-amber/40" : ""}`}
              style={pebbleStyle(day)}
            />
          </span>
        );
      })}
    </div>
  );
}
