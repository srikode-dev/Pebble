import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/envConfig.js";

// Only this algorithm and issuer are accepted, so a token made any other way is refused
const ALGORITHM = "HS256";
const ISSUER = "pebble-api";

// A token is signed, not secret: anyone holding it can read it. Never put private data in here.
export const createToken = (user) =>
  jwt.sign({ userId: user._id, tokenVersion: user.tokenVersion }, JWT_SECRET, {
    algorithm: ALGORITHM,
    issuer: ISSUER,
    expiresIn: "7d",
  });

/** Throws when the token is changed, expired or not ours */
export const readToken = (token) => jwt.verify(token, JWT_SECRET, { algorithms: [ALGORITHM], issuer: ISSUER });
