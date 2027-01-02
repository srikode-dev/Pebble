import mongoose from "mongoose";

// The current balance is NOT stored here. balanceService.js calculates it.
// For credit cards, openingBalance <= 0 represents initial credit used (e.g. -320000 = ₹3,200 used).
const accountSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, required: true, trim: true, lowercase: true },
    purpose: { type: String, trim: true, default: "" },
    openingBalance: { type: Number, required: true }, // paise
    openingDate: { type: String, required: true }, // "2027-01-01"
    creditLimit: { type: Number, default: null }, // optional limit in paise for credit cards
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Account", accountSchema);
