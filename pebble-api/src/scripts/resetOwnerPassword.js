// Run when the owner forgot their password: pnpm reset-owner-password
import mongoose from "mongoose";
import connectDb from "../config/db.js";
import User from "../models/User.js";
import { hashPassword } from "../services/userService.js";
import { password } from "../validators/common.js";

const { OWNER_PASSWORD } = process.env;
if (!OWNER_PASSWORD || OWNER_PASSWORD === "choose-a-strong-password") {
  console.error("Set a new OWNER_PASSWORD in pebble-api/.env first. Nothing was changed.");
  process.exit(1);
}

await connectDb();

const owner = await User.findOne({ role: "owner" });
if (!owner) {
  console.error("No owner account found. Run pnpm create-owner first.");
  process.exitCode = 1;
} else {
  owner.passwordHash = await hashPassword(password.parse(OWNER_PASSWORD));
  owner.mustChangePassword = false;
  owner.tokenVersion += 1;
  await owner.save();
  console.log(`Password updated for ${owner.email}. Now remove OWNER_PASSWORD from the .env file.`);
}

await mongoose.disconnect();
