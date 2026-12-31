import mongoose from "mongoose";

// Counts failed tries per visitor. The key is a hash, so no IP address is saved.
const loginAttemptSchema = new mongoose.Schema({
  _id: String,
  hits: { type: Number, required: true },
  resetAt: { type: Date, required: true },
});

// MongoDB removes a counter by itself soon after its waiting time is over
loginAttemptSchema.index({ resetAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("LoginAttempt", loginAttemptSchema);
