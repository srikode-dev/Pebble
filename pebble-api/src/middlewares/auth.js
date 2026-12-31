import User from "../models/User.js";
import httpError from "../utils/httpError.js";
import { readToken } from "../utils/token.js";

/** Checks the login token and puts the logged-in person in req.user */
export const isAuthenticated = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) throw httpError(401, "Please log in");

  let payload;
  try {
    payload = readToken(token);
  } catch {
    throw httpError(401, "Your session has ended. Please log in again.");
  }

  const user = await User.findById(payload.userId);
  const isValid = user && user.isActive && user.tokenVersion === payload.tokenVersion;
  if (!isValid) throw httpError(401, "Your session has ended. Please log in again.");

  req.user = user;
  next();
};

/** Friends must replace the temporary password before using the app */
export const hasOwnPassword = (req, res, next) => {
  if (req.user.mustChangePassword) throw httpError(403, "Please set your own password first");
  next();
};

export const isOwner = (req, res, next) => {
  if (req.user.role !== "owner") throw httpError(403, "Only the owner can do this");
  next();
};
