import Counter from "../models/Counter.js";
import { formatCode, toCodeName } from "../utils/transactionCode.js";

/**
 * The next free code, such as "tran-food-001". Use "transfer" as the name for transfers.
 * MongoDB raises the number in one step, so two entries saved together never get the same code.
 */
export const getNextCode = async (userId, categoryName) => {
  const codeName = toCodeName(categoryName);
  const counter = await Counter.findOneAndUpdate(
    { userId, codeName },
    { $inc: { lastNumber: 1 } },
    { upsert: true, returnDocument: "after" }
  );
  return formatCode(codeName, counter.lastNumber);
};
