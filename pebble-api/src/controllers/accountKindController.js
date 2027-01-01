import AccountKind from "../models/AccountKind.js";
import { ensureAccountKinds, makeKindKey } from "../services/accountKindService.js";
import httpError from "../utils/httpError.js";
import { createAccountKindSchema, updateAccountKindSchema } from "../validators/moneyValidator.js";

/** GET /account-kinds */
export const listAccountKinds = async (req, res) => {
  await ensureAccountKinds(req.user._id);
  const accountKinds = await AccountKind.find({ userId: req.user._id }).sort({ createdAt: 1, _id: 1 });
  res.json({ success: true, accountKinds });
};

/** POST /account-kinds */
export const createAccountKind = async (req, res) => {
  await ensureAccountKinds(req.user._id);
  const data = createAccountKindSchema.parse(req.body);
  const key = await makeKindKey(req.user._id, data.name);
  const accountKind = await AccountKind.create({ ...data, key, userId: req.user._id });
  res.status(201).json({ success: true, accountKind });
};

/** PATCH /account-kinds/:id */
export const updateAccountKind = async (req, res) => {
  const changes = updateAccountKindSchema.parse(req.body);
  const accountKind = await AccountKind.findOne({ _id: req.params.id, userId: req.user._id });
  if (!accountKind) throw httpError(404, "Account kind not found");

  accountKind.set(changes);
  await accountKind.save();
  res.json({ success: true, accountKind });
};
