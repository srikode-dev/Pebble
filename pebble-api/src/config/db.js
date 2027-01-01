import mongoose from "mongoose";
import logger from "./logger.js";
import { MONGO_URI } from "./envConfig.js";

let pendingConnection = null;

/** Reuses a single connection across serverless invocations instead of racing on cold start */
const connectDb = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (pendingConnection) return pendingConnection;

  pendingConnection = mongoose
    .connect(MONGO_URI)
    .then((conn) => {
      logger.info("Database connected");
      return conn;
    })
    .catch((error) => {
      pendingConnection = null;
      logger.error(`Database connection failed: ${error.message}`);
      if (process.env.VERCEL !== "1") process.exit(1);
      throw error;
    });

  return pendingConnection;
};

export default connectDb;
