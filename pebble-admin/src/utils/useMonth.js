import { useSearchParams } from "react-router-dom";
import { currentMonth } from "./dates.js";

/** The chosen month lives in the address (?month=2027-01), so going back shows the same month again */
export default function useMonth() {
  const [params, setParams] = useSearchParams();
  const fromAddress = params.get("month");
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(fromAddress) && fromAddress <= currentMonth() ? fromAddress : currentMonth();

  const setMonth = (value) =>
    setParams((current) => {
      current.set("month", value);
      return current;
    }, { replace: true });

  return [month, setMonth];
}
