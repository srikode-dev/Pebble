import { Calendar } from "lucide-react";
import { currentMonth, monthAndYear, shiftMonth } from "../utils/dates.js";
import Select from "./ui/Select.jsx";

/** The last 12 months, newest first. Used on History, Accounts and Reports. */
export default function MonthPicker({ month, onChange }) {
  const options = Array.from({ length: 12 }, (_, index) => {
    const value = shiftMonth(currentMonth(), -index);
    return { value, label: monthAndYear(value) };
  });

  return (
    <Select
      ariaLabel="Month"
      value={month}
      onChange={onChange}
      options={options}
      variant="pill"
      align="right"
      leadingIcon={Calendar}
    />
  );
}
