// The API sends and receives paise (whole numbers). Rupees exist only on the screen.

const plain = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const withPaise = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2 });

/** 1336000 -> "₹13,360" and 15050 -> "₹150.50" */
export const formatMoney = (paise) => {
  const rupees = Math.abs(paise) / 100;
  const text = Number.isInteger(rupees) ? plain.format(rupees) : withPaise.format(rupees);
  return `${paise < 0 ? "−" : ""}₹${text}`;
};

/** For estimates such as averages: 70714 -> "₹707" */
export const formatRounded = (paise) => formatMoney(Math.floor(paise / 100) * 100);

/** "150.5" -> 15050 and "2,000" -> 200000 */
export const toPaise = (text) => Math.round(Number(text.replaceAll(",", "") || 0) * 100);

/** Shows an amount while it is being typed: "8000." -> "₹8,000." */
export const formatTyped = (text) => {
  const [rupees, decimals] = (text || "0").split(".");
  return `₹${plain.format(Number(rupees))}${decimals === undefined ? "" : `.${decimals}`}`;
};

/** 15050 -> "150.5", used when an entry is opened for editing */
export const toRupeeText = (paise) => String(paise / 100);
