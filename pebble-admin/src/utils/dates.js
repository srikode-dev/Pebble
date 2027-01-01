const TIME_ZONE = "Asia/Kolkata";

const toDateText = (date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);

/** "2027-01-14" */
export const today = () => toDateText(new Date());
export const currentMonth = () => today().slice(0, 7);
export const yesterday = () => toDateText(new Date(Date.now() - 24 * 60 * 60 * 1000));

/** A moment from the API, such as "2027-01-13T19:00:00.000Z", becomes its day in India: "2027-01-14" */
export const timeToDate = (time) => toDateText(new Date(time));

const show = (dateText, options) =>
  new Date(`${dateText}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...options });

/** "2027-01-14" -> "Thu, 14 Jan" */
export const shortDate = (dateText) => show(dateText, { weekday: "short", day: "numeric", month: "short" });

/** "2027-01-14" -> "14 Jan" */
export const dayAndMonth = (dateText) => show(dateText, { day: "numeric", month: "short" });

/** "Thu, 14 Jan", or "Today" / "Yesterday" */
export const dayLabel = (dateText) => {
  if (dateText === today()) return "Today";
  if (dateText === yesterday()) return "Yesterday";
  return shortDate(dateText);
};

/** shiftDays("2027-01-01", -1) gives "2026-12-31" */
export const shiftDays = (dateText, change) => {
  const [year, month, day] = dateText.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + change)).toISOString().slice(0, 10);
};

/** Monday–Sunday week range around today, shifted by `weekOffset` weeks (0 = this week, -1 = last week) */
export const weekRange = (weekOffset = 0) => {
  const anchor = today();
  const weekday = new Date(`${anchor}T00:00:00Z`).getUTCDay(); // 0 = Sun, 1 = Mon ...
  const daysSinceMonday = (weekday + 6) % 7;
  const from = shiftDays(anchor, -daysSinceMonday + weekOffset * 7);
  const to = shiftDays(from, 6);
  return { from, to, label: `${dayAndMonth(from)} – ${dayAndMonth(to)}` };
};

/** shiftMonth("2027-01", -1) gives "2026-12" */
export const shiftMonth = (month, change) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + change, 1)).toISOString().slice(0, 7);
};

/** "2027-01" -> "31 Jan" */
export const lastDayLabel = (month) => {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
  return dayAndMonth(lastDay);
};

/** "2027-01" -> "January 2027" */
export const monthAndYear = (month) => show(`${month}-01`, { month: "long", year: "numeric" });

/** "2027-01" -> "Jan" */
export const shortMonth = (month) => show(`${month}-01`, { month: "short" });

/** "2027-01" -> "January" */
export const monthName = (month) => show(`${month}-01`, { month: "long" });
