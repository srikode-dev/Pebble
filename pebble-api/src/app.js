import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import corsOptions from "./config/cors.js";
import connectDb from "./config/db.js";
import { VAPID_PUBLIC_KEY } from "./config/envConfig.js";
import { logStream } from "./config/logger.js";
import { runDailyReminderCron } from "./controllers/notificationController.js";
import errorHandler from "./middlewares/errorHandler.js";
import payloadCrypto from "./middlewares/payloadCrypto.js";
import { globalLimiter } from "./middlewares/rateLimiter.js";
import router from "./routes/index.js";
import { SERVER_PUBLIC_KEY } from "./utils/payloadCrypto.js";

const app = express();

// Vercel sits in front of the app. This lets the rate limiter see the real visitor IP.
app.set("trust proxy", 1);

app.use(helmet());
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));
app.use(morgan("tiny", { stream: logStream }));
app.use(express.json({ limit: "32kb" }));
app.use(globalLimiter);

app.get("/", (req, res) => res.json({ success: true, message: "Pebble API is running" }));

// Tokens and money data must not stay in a browser or proxy cache
app.use("/api/v1", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Public key for payload encryption and Web Push (no database call required)
app.get("/api/v1/security/key", (req, res) => {
  res.json({ success: true, publicKey: SERVER_PUBLIC_KEY, vapidPublicKey: VAPID_PUBLIC_KEY || null });
});

// Ensure MongoDB is connected on cold starts before handling API routes
app.use("/api/v1", async (req, res, next) => {
  await connectDb();
  next();
});

app.get("/api/v1/cron/daily-reminder", runDailyReminderCron);
app.use("/api/v1", payloadCrypto, router);

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use(errorHandler); // must stay last

export default app;
