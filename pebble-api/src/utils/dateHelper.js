// Dates are plain text: a day is "2027-01-14" and a month is "2027-01".
// Text dates sort correctly and can never shift to another day because of time zones.

const TIME_ZONE = "Asia/Kolkata";

/** Today's date in India, even when the server runs in another country. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());

export const currentMonth = () => today().slice(0, 7);

export const daysInMonth = (month) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
};

export const firstDay = (month) => `${month}-01`;
export const lastDay = (month) => `${month}-${daysInMonth(month)}`;

/** shiftMonth("2027-01", -1) gives "2026-12" */
export const shiftMonth = (month, change) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + change, 1)).toISOString().slice(0, 7);
};

/** False for dates that don't exist, such as 2027-02-30 */
export const isRealDate = (text) => {
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
};
