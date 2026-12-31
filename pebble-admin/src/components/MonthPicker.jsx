import { currentMonth, monthAndYear, shiftMonth } from "../utils/dates.js";

/** The last 12 months, newest first. Used on History, Accounts and Reports. */
export default function MonthPicker({ month, onChange }) {
  const months = Array.from({ length: 12 }, (_, index) => shiftMonth(currentMonth(), -index));

  return (
    <select aria-label="Month" value={month} onChange={(event) => onChange(event.target.value)} className="h-11 rounded-full bg-white px-3.5 font-bold">
      {months.map((item) => (
        <option key={item} value={item}>{monthAndYear(item)}</option>
      ))}
    </select>
  );
}
