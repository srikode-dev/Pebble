import mongoose from "mongoose";

const accountKindSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    key: { type: String, required: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    icon: { type: String, default: "daily" }, // maps to a visual preset in the admin app
    hint: { type: String, trim: true, default: "" },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

accountKindSchema.index({ userId: 1, key: 1 }, { unique: true });
accountKindSchema.index({ userId: 1, name: 1 }, { unique: true });

export default mongoose.model("AccountKind", accountKindSchema);
