import mongoose from "mongoose";

// One document = one entry. A transfer is also ONE document, so half a transfer can't exist.
export const transactionFields = {
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  code: { type: String, required: true, immutable: true }, // "tran-food-001", never changes after saving
  type: { type: String, enum: ["expense", "income", "transfer"], required: true },
  amount: { type: Number, required: true, min: 1 }, // paise, always positive
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true }, // "from" for a transfer
  toAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null }, // transfers only
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null }, // not for transfers
  date: { type: String, required: true }, // "2027-01-14"
  note: { type: String, trim: true, default: "" },
};

const transactionSchema = new mongoose.Schema(transactionFields, { timestamps: true });

transactionSchema.index({ userId: 1, date: -1, createdAt: -1, _id: -1 });
transactionSchema.index({ userId: 1, code: 1 }, { unique: true });

export default mongoose.model("Transaction", transactionSchema);
