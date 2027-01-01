import mongoose from "mongoose";

// owner  = you. Can add and pause friends.
// member = a friend. Can only see their own data.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false }, // never returned by accident
    role: { type: String, enum: ["owner", "member"], default: "member" },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 }, // raising this logs the person out everywhere
    defaultAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null },
    dailyBudget: { type: Number, default: 10000 }, // ₹100 in paise
    reminderEnabled: { type: Boolean, default: false },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
