import User from "../models/User.js";
import { createUser, hashPassword } from "../services/userService.js";
import httpError from "../utils/httpError.js";
import { addFriendSchema, resetPasswordSchema, updateFriendSchema } from "../validators/userValidator.js";

// The owner manages logins only. Nothing here returns a friend's money data.
const publicFriend = ({ _id, name, email, isActive, lastLoginAt, createdAt }) => ({
  id: _id, name, email, isActive, lastLoginAt, createdAt,
});

const findFriend = async (id) => {
  const friend = await User.findOne({ _id: id, role: "member" });
  if (!friend) throw httpError(404, "Friend not found");
  return friend;
};

/** GET /friends */
export const listFriends = async (req, res) => {
  const friends = await User.find({ role: "member" }).sort({ createdAt: -1 });
  res.json({ success: true, friends: friends.map(publicFriend) });
};

/** POST /friends */
export const addFriend = async (req, res) => {
  const { name, email, temporaryPassword } = addFriendSchema.parse(req.body);
  const friend = await createUser({ name, email, password: temporaryPassword });
  res.status(201).json({ success: true, friend: publicFriend(friend) });
};

/** PATCH /friends/:id - pause or allow a friend */
export const updateFriend = async (req, res) => {
  const { isActive } = updateFriendSchema.parse(req.body);
  const friend = await findFriend(req.params.id);
  friend.isActive = isActive;
  if (!isActive) friend.tokenVersion += 1; // old logins stay ended, even after the friend is allowed again
  await friend.save();
  res.json({ success: true, friend: publicFriend(friend) });
};

/** POST /friends/:id/reset-password */
export const resetFriendPassword = async (req, res) => {
  const { temporaryPassword } = resetPasswordSchema.parse(req.body);
  const friend = await findFriend(req.params.id);
  friend.passwordHash = await hashPassword(temporaryPassword);
  friend.mustChangePassword = true;
  friend.tokenVersion += 1; // ends their current logins
  await friend.save();
  res.json({ success: true, friend: publicFriend(friend) });
};
