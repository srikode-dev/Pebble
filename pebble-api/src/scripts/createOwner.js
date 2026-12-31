// Run once: pnpm create-owner
import mongoose from "mongoose";
import connectDb from "../config/db.js";
import User from "../models/User.js";
import { createUser } from "../services/userService.js";
import { email, name, password } from "../validators/common.js";

// The sample values are public, so they must never become a real login
const { OWNER_EMAIL, OWNER_PASSWORD } = process.env;
if (OWNER_EMAIL === "you@example.com" || OWNER_PASSWORD === "choose-a-strong-password") {
  console.error("Replace the sample OWNER_ values in the .env file first. Nothing was changed.");
  process.exit(1);
}

await connectDb();

if (await User.exists({ role: "owner" })) {
  console.log("An owner already exists. Nothing was changed.");
} else {
  const owner = await createUser({
    name: name.parse(process.env.OWNER_NAME),
    email: email.parse(OWNER_EMAIL),
    password: password.parse(OWNER_PASSWORD),
    role: "owner",
    mustChangePassword: false,
  });
  console.log(`Owner created: ${owner.email}. Now remove OWNER_PASSWORD from the .env file.`);
}

await mongoose.disconnect();
