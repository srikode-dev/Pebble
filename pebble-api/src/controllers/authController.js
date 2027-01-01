import bcrypt from "bcrypt";
import Account from "../models/Account.js";
import User from "../models/User.js";
import { hashPassword } from "../services/userService.js";
import httpError from "../utils/httpError.js";
import { createToken } from "../utils/token.js";
import { changePasswordSchema, loginSchema, updateMeSchema } from "../validators/userValidator.js";

// Compared when the email is unknown, so both cases take the same time to answer
const DUMMY_HASH = await hashPassword("no-account-uses-this");

// Only these fields ever leave the server
const publicUser = ({ _id, name, email, role, mustChangePassword, defaultAccountId, dailyBudget, reminderEnabled }) => ({
  id: _id,
  name,
  email,
  role,
  mustChangePassword,
  defaultAccountId,
  dailyBudget: dailyBudget ?? 10000,
  reminderEnabled: Boolean(reminderEnabled),
});

/** POST /auth/login */
export const login = async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email }).select("+passwordHash");
  const isMatch = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  const isCorrect = user && isMatch;
  // Same message for both cases, so nobody can find out which emails have an account
  if (!isCorrect) throw httpError(401, "Wrong email or password");
  if (!user.isActive) throw httpError(403, "This account is paused. Please contact the owner.");

  user.lastLoginAt = new Date();
  await user.save();
  res.json({ success: true, token: createToken(user), user: publicUser(user) });
};

/** GET /auth/me */
export const getMe = (req, res) => res.json({ success: true, user: publicUser(req.user) });

/** PATCH /auth/me - change name or default account */
export const updateMe = async (req, res) => {
  const changes = updateMeSchema.parse(req.body);

  if (changes.defaultAccountId) {
    const account = await Account.findOne({ _id: changes.defaultAccountId, userId: req.user._id, isArchived: false });
    if (!account) throw httpError(404, "Account not found");
  }

  req.user.set(changes);
  await req.user.save();
  res.json({ success: true, user: publicUser(req.user) });
};

/** POST /auth/change-password - also logs out every other device */
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) throw httpError(400, "Current password is wrong");
  if (currentPassword === newPassword) throw httpError(400, "Choose a different password");

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  user.tokenVersion += 1;
  await user.save();
  res.json({ success: true, token: createToken(user), user: publicUser(user) });
};
