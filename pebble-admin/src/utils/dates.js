const TIME_ZONE = "Asia/Kolkata";

const toDateText = (date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);

/** "2027-01-14" */
export const today = () => toDateText(new Date());
export const yesterday = () => toDateText(new Date(Date.now() - 24 * 60 * 60 * 1000));

const show = (dateText, options) =>
  new Date(`${dateText}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...options });

/** "2027-01-14" -> "Thu, 14 Jan" */
export const shortDate = (dateText) => show(dateText, { weekday: "short", day: "numeric", month: "short" });

/** "Thu, 14 Jan", or "Today" / "Yesterday" */
export const dayLabel = (dateText) => {
  if (dateText === today()) return "Today";
  if (dateText === yesterday()) return "Yesterday";
  return shortDate(dateText);
};

/** "2027-01" -> "January" */
export const monthName = (month) => show(`${month}-01`, { month: "long" });
