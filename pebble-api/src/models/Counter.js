import mongoose from "mongoose";

// Remembers the last number used for each person and category name.
// Counting the entries instead would reuse a number after a delete.
const counterSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  codeName: { type: String, required: true }, // "food", or "transfer"
  lastNumber: { type: Number, default: 0 },
});

counterSchema.index({ userId: 1, codeName: 1 }, { unique: true });

export default mongoose.model("Counter", counterSchema);
