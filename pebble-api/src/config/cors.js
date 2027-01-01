import { CLIENT_URLS } from "./envConfig.js";

// Only our own admin app may call this API from a browser.
// Requests without an origin (Postman, curl) are allowed; they still need a login token.
const corsOptions = {
  origin: (origin, callback) => callback(null, !origin || CLIENT_URLS.includes(origin)),
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Pebble-Key"],
  optionsSuccessStatus: 204,
};

export default corsOptions;
