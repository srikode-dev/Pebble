import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import corsOptions from "./config/cors.js";
import { logStream } from "./config/logger.js";
import { globalLimiter } from "./middlewares/rateLimiter.js";
import errorHandler from "./middlewares/errorHandler.js";
import router from "./routes/index.js";

const app = express();

// Vercel sits in front of the app. This lets the rate limiter see the real visitor IP.
app.set("trust proxy", 1);

app.use(helmet());
app.use(cors(corsOptions));
app.use(morgan("tiny", { stream: logStream }));
app.use(express.json({ limit: "20kb" }));
app.use(globalLimiter);

app.get("/", (req, res) => res.json({ success: true, message: "Pebble API is running" }));

// Tokens and money data must not stay in a browser or proxy cache
app.use("/api/v1", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api/v1", router);

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use(errorHandler); // must stay last

export default app;
