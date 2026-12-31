import mongoose from "mongoose";
import { transactionFields } from "./Transaction.js";

// Deleted entries live here, so they can be restored. They keep their id, code and dates.
// A separate collection means no balance or report can count a deleted entry by mistake.
const archivedTransactionSchema = new mongoose.Schema({
  ...transactionFields,
  createdAt: { type: Date, required: true },
  updatedAt: { type: Date, required: true },
  deletedAt: { type: Date, required: true },
});

archivedTransactionSchema.index({ userId: 1, deletedAt: -1 });

export default mongoose.model("ArchivedTransaction", archivedTransactionSchema);
