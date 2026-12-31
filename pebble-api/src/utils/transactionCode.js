/** "Eating out" becomes "eating-out". Letters of every language are kept. */
export const toCodeName = (name) =>
  name
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "") || "other";

/** formatCode("food", 1) gives "tran-food-001". After 999 it simply grows: "tran-food-1000". */
export const formatCode = (codeName, number) => `tran-${codeName}-${String(number).padStart(3, "0")}`;
