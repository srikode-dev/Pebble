import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["expense", "income"], required: true },
    icon: { type: String, default: "other" }, // a key the admin app turns into an icon and colour
    monthlyLimit: { type: Number, default: null }, // paise, null = no limit
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One person can't have two "Food" expense categories
categorySchema.index({ userId: 1, type: 1, name: 1 }, { unique: true });

export default mongoose.model("Category", categorySchema);
