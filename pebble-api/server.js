import app from "./src/app.js";
import connectDb from "./src/config/db.js";
import logger from "./src/config/logger.js";
import { NODE_ENV, PORT } from "./src/config/envConfig.js";

connectDb().catch(() => {});

// Vercel starts the server by itself. Everywhere else we start it here.
if (process.env.VERCEL !== "1") {
  app.listen(PORT, () => logger.info(`Pebble API running on port ${PORT} (${NODE_ENV})`));
}

export default app;
