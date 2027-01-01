import axios from "axios";

const bytesToBase64 = (bytes) => {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
};

const base64ToBytes = (base64) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

let sessionPromise = null;

export const isCryptoSupported = () => Boolean(globalThis.crypto?.subtle);

/**
 * Performs an ephemeral P-256 ECDH handshake with the API once per page session
 * and derives a shared AES-256-GCM key for request/response payload encryption.
 */
export const getCryptoSession = (baseURL) => {
  if (!isCryptoSupported()) return Promise.resolve(null);
  if (sessionPromise) return sessionPromise;

  sessionPromise = (async () => {
    const [{ data }, clientKeyPair] = await Promise.all([
      axios.get(`${baseURL}/security/key`),
      crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]),
    ]);

    const serverPubKey = await crypto.subtle.importKey(
      "raw",
      base64ToBytes(data.publicKey),
      { name: "ECDH", namedCurve: "P-256" },
      false,
      []
    );

    const [sharedBits, clientRawPub] = await Promise.all([
      crypto.subtle.deriveBits({ name: "ECDH", public: serverPubKey }, clientKeyPair.privateKey, 256),
      crypto.subtle.exportKey("raw", clientKeyPair.publicKey),
    ]);

    const keyDigest = await crypto.subtle.digest("SHA-256", sharedBits);
    const aesKey = await crypto.subtle.importKey("raw", keyDigest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);

    return { aesKey, clientKeyHeader: bytesToBase64(new Uint8Array(clientRawPub)) };
  })().catch((error) => {
    sessionPromise = null; // allow retry on next request
    throw error;
  });

  return sessionPromise;
};

export const encryptPayload = async (aesKey, value) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(value));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, plaintext));
  const combined = new Uint8Array(iv.length + encrypted.length);
  combined.set(iv, 0);
  combined.set(encrypted, iv.length);
  return bytesToBase64(combined);
};

export const decryptPayload = async (aesKey, envelopeBase64) => {
  const bytes = base64ToBytes(envelopeBase64);
  const iv = bytes.slice(0, 12);
  const ciphertext = bytes.slice(12);
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, aesKey, ciphertext);
  return JSON.parse(new TextDecoder().decode(plaintext));
};
