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

/** For small chart labels: 2890000 -> "28.9k", 12500000 -> "1.3L" */
export const formatShort = (paise) => {
  const rupees = paise / 100;
  if (rupees < 1000) return String(Math.round(rupees));
  if (rupees < 99950) return `${(rupees / 1000).toFixed(1)}k`;
  if (rupees < 9995000) return `${(rupees / 100000).toFixed(1)}L`;
  return `${(rupees / 10000000).toFixed(1)}Cr`;
};

/** "150.5" -> 15050 and "2,000" -> 200000 */
export const toPaise = (text) => Math.round(Number(text.replaceAll(",", "") || 0) * 100);

/** Shows an amount while it is being typed: "8000." -> "₹8,000." */
export const formatTyped = (text) => {
  const [rupees, decimals] = (text || "0").split(".");
  return `₹${plain.format(Number(rupees))}${decimals === undefined ? "" : `.${decimals}`}`;
};

/** 15050 -> "150.5", used when an entry is opened for editing */
export const toRupeeText = (paise) => String(paise / 100);
