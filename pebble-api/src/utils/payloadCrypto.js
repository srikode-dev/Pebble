import crypto from "node:crypto";
import { JWT_SECRET } from "../config/envConfig.js";

// Deterministic P-256 ECDH keypair derived from JWT_SECRET so serverless instances share one public key
const deriveServerEcdh = () => {
  for (let counter = 0; counter < 16; counter += 1) {
    const privateKey = crypto.createHmac("sha256", "pebble-ecdh-v1").update(`${JWT_SECRET}:${counter}`).digest();
    try {
      const ecdh = crypto.createECDH("prime256v1");
      ecdh.setPrivateKey(privateKey);
      return ecdh;
    } catch {
      // Retry if candidate is outside curve order
    }
  }
  throw new Error("Could not derive ECDH key");
};

const serverEcdh = deriveServerEcdh();
export const SERVER_PUBLIC_KEY = serverEcdh.getPublicKey(null, "uncompressed").toString("base64");

/** Derives a 256-bit AES key from the client's uncompressed P-256 public key */
export const deriveSharedAesKey = (clientPublicKeyBase64) => {
  const clientKeyBytes = Buffer.from(clientPublicKeyBase64, "base64");
  const sharedSecret = serverEcdh.computeSecret(clientKeyBytes);
  return crypto.createHash("sha256").update(sharedSecret).digest();
};

/** Encrypts a JSON-serializable object into base64(iv || ciphertext || authTag) */
export const encryptJson = (aesKey, value) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", aesKey, iv);
  const plaintext = Buffer.from(JSON.stringify(value), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, encrypted, tag]).toString("base64");
};

/** Decrypts base64(iv || ciphertext || authTag) back to the parsed JS value */
export const decryptJson = (aesKey, envelopeBase64) => {
  const bytes = Buffer.from(envelopeBase64, "base64");
  if (bytes.length < 28) throw new Error("Invalid encrypted payload");
  const iv = bytes.subarray(0, 12);
  const tag = bytes.subarray(bytes.length - 16);
  const ciphertext = bytes.subarray(12, bytes.length - 16);
  const decipher = crypto.createDecipheriv("aes-256-gcm", aesKey, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  return JSON.parse(plaintext);
};
