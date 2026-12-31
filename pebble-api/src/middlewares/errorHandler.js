import { ZodError } from "zod";
import logger from "../config/logger.js";

/**
 * Every error in the app ends here. Express 5 also sends errors from async
 * controllers here by itself, so controllers don't need try/catch.
 */
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  // Wrong input: tell the user the first thing to fix
  if (err instanceof ZodError) {
    return res.status(400).json({ success: false, message: err.issues[0].message });
  }

  // MongoDB code 11000 = a unique value already exists
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: "This already exists" });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode < 500) return res.status(statusCode).json({ success: false, message: err.message });

  // Our own bug: log the details, but never show them to the user
  logger.error(err.stack);
  return res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
};

export default errorHandler;
