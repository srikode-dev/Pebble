import { createHmac } from "node:crypto";
import { JWT_SECRET } from "../config/envConfig.js";
import LoginAttempt from "../models/LoginAttempt.js";

/**
 * Keeps the counters of express-rate-limit in MongoDB.
 * Vercel can run several copies of this server. Counters in memory would give each copy its own 5 tries.
 */
export default class MongoLimitStore {
  localKeys = false; // every copy of the server shares these counters

  constructor(name) {
    this.prefix = name; // keeps the login and password counters apart
  }

  init({ windowMs }) {
    this.windowMs = windowMs;
  }

  idFor(key) {
    return createHmac("sha256", JWT_SECRET).update(`${this.prefix}:${key}`).digest("hex");
  }

  /** Counts one try. Starts again at 1 when the waiting time is over. One step, so tries at the same time all count. */
  async increment(key) {
    const now = new Date();
    const isRunning = { $gt: ["$resetAt", now] };
    const counter = await LoginAttempt.findOneAndUpdate(
      { _id: this.idFor(key) },
      [
        {
          $set: {
            hits: { $cond: [isRunning, { $add: ["$hits", 1] }, 1] },
            resetAt: { $cond: [isRunning, "$resetAt", new Date(now.getTime() + this.windowMs)] },
          },
        },
      ],
      { upsert: true, returnDocument: "after", updatePipeline: true }
    );
    return { totalHits: counter.hits, resetTime: counter.resetAt };
  }

  /** Takes a try back, because a successful login doesn't count */
  async decrement(key) {
    await LoginAttempt.updateOne({ _id: this.idFor(key), hits: { $gt: 0 } }, { $inc: { hits: -1 } });
  }

  async resetKey(key) {
    await LoginAttempt.deleteOne({ _id: this.idFor(key) });
  }
}
