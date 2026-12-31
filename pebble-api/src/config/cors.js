import { CLIENT_URLS } from "./envConfig.js";

// Only our own admin app may call this API from a browser.
// Requests without an origin (Postman, curl) are allowed; they still need a login token.
const corsOptions = {
  origin: (origin, callback) => callback(null, !origin || CLIENT_URLS.includes(origin)),
};

export default corsOptions;
