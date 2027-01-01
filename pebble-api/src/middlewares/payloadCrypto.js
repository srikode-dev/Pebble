import httpError from "../utils/httpError.js";
import { decryptJson, deriveSharedAesKey, encryptJson } from "../utils/payloadCrypto.js";

/**
 * Transparently decrypts incoming { e } envelopes and encrypts outgoing JSON responses
 * when the client sends an ephemeral P-256 public key in X-Pebble-Key.
 */
const payloadCrypto = (req, res, next) => {
  const clientKey = req.headers["x-pebble-key"];
  if (!clientKey) return next();

  let aesKey;
  try {
    aesKey = deriveSharedAesKey(String(clientKey));
  } catch {
    throw httpError(400, "Invalid encryption key");
  }

  if (req.body && typeof req.body === "object" && typeof req.body.e === "string") {
    try {
      req.body = decryptJson(aesKey, req.body.e);
    } catch {
      throw httpError(400, "Could not read encrypted request");
    }
  }

  const originalJson = res.json.bind(res);
  res.json = (body) => originalJson({ e: encryptJson(aesKey, body) });
  next();
};

export default payloadCrypto;
