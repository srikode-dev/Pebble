import assert from "node:assert/strict";
import { webcrypto as subtleCrypto } from "node:crypto";
import test, { after, before } from "node:test";
import { addPerson, call, PASSWORD, startTestApp, stopTestApp } from "./testApp.js";

let person;
before(async () => {
  await startTestApp();
  person = await addPerson("Neha", "owner");
});
after(stopTestApp);

const toBase64 = (bytes) => Buffer.from(bytes).toString("base64");
const fromBase64 = (str) => new Uint8Array(Buffer.from(str, "base64"));

test("encrypts and decrypts payloads end-to-end using Web Crypto ECDH + AES-256-GCM", async () => {
  const { status: keyStatus, body: keyBody } = await call("GET", "/security/key");
  assert.equal(keyStatus, 200);
  assert.ok(keyBody.publicKey);

  const clientKeyPair = await subtleCrypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
  const serverPubKey = await subtleCrypto.subtle.importKey(
    "raw",
    fromBase64(keyBody.publicKey),
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
  const [sharedBits, clientRawPub] = await Promise.all([
    subtleCrypto.subtle.deriveBits({ name: "ECDH", public: serverPubKey }, clientKeyPair.privateKey, 256),
    subtleCrypto.subtle.exportKey("raw", clientKeyPair.publicKey),
  ]);
  const digest = await subtleCrypto.subtle.digest("SHA-256", sharedBits);
  const aesKey = await subtleCrypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  const headers = { "X-Pebble-Key": toBase64(new Uint8Array(clientRawPub)) };

  const encrypt = async (obj) => {
    const iv = subtleCrypto.getRandomValues(new Uint8Array(12));
    const plaintext = new TextEncoder().encode(JSON.stringify(obj));
    const cipher = new Uint8Array(await subtleCrypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, plaintext));
    const combined = new Uint8Array(iv.length + cipher.length);
    combined.set(iv, 0);
    combined.set(cipher, iv.length);
    return toBase64(combined);
  };

  const decrypt = async (envelope) => {
    const bytes = fromBase64(envelope);
    const plaintext = await subtleCrypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, aesKey, bytes.slice(12));
    return JSON.parse(new TextDecoder().decode(plaintext));
  };

  // Encrypted login request + encrypted response
  const loginRes = await call("POST", "/auth/login", {
    headers,
    body: { e: await encrypt({ email: person.email, password: PASSWORD }) },
  });
  assert.equal(loginRes.status, 200);
  assert.equal(typeof loginRes.body.e, "string");
  assert.equal(loginRes.body.token, undefined);

  const decryptedLogin = await decrypt(loginRes.body.e);
  assert.equal(decryptedLogin.success, true);
  assert.ok(decryptedLogin.token);

  // Encrypted account creation + encrypted response
  const createRes = await call("POST", "/accounts", {
    token: decryptedLogin.token,
    headers,
    body: { e: await encrypt({ name: "BOI", type: "daily", purpose: "Daily spends", openingBalance: 0, openingDate: "2027-01-01" }) },
  });
  assert.equal(createRes.status, 201);
  const decryptedAccount = await decrypt(createRes.body.e);
  assert.equal(decryptedAccount.account.name, "BOI");

  // Encrypted error response
  const badRes = await call("POST", "/auth/login", {
    headers,
    body: { e: await encrypt({ email: person.email, password: "wrong-password" }) },
  });
  assert.equal(badRes.status, 401);
  const decryptedError = await decrypt(badRes.body.e);
  assert.equal(decryptedError.message, "Wrong email or password");
});
