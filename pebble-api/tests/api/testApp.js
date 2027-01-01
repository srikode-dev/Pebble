import assert from "node:assert/strict";
import mongoose from "mongoose";
import app from "../../src/app.js";
import { MONGO_URI } from "../../src/config/envConfig.js";
import { createUser } from "../../src/services/userService.js";
import { createToken } from "../../src/utils/token.js";

// Every test file gets its own temporary database, so real data is never touched
const TEST_DB = `pebble-test-${Date.now()}-${process.pid}`;
let server;

export const startTestApp = async () => {
  await mongoose.connect(MONGO_URI, { dbName: TEST_DB });
  assert.equal(mongoose.connection.name, TEST_DB);
  // Loading the app also loaded every model. Wait until the unique indexes are ready.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
};

export const stopTestApp = async () => {
  server?.close();
  if (mongoose.connection.name === TEST_DB) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

/** call("POST", "/accounts", { token, body }) gives { status, body } */
export const call = async (method, path, { token, body, headers = {} } = {}) => {
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
};

export const PASSWORD = "Test-password-1";

/** A person who is ready to use the app, with their login token */
export const addPerson = async (name, role = "member") => {
  const email = `${name.toLowerCase()}@test.example`;
  const user = await createUser({ name, email, password: PASSWORD, role, mustChangePassword: false });
  return { id: String(user._id), email, token: createToken(user) };
};

export const addAccount = async (token, fields) => {
  const { status, body } = await call("POST", "/accounts", { token, body: fields });
  assert.equal(status, 201, body.message);
  return body.account._id;
};

export const findCategory = async (token, name, type = "expense") => {
  const { body } = await call("GET", "/categories", { token });
  return body.categories.find((category) => category.name === name && category.type === type)._id;
};

export const addEntry = async (token, fields) => {
  const { status, body } = await call("POST", "/transactions", { token, body: fields });
  assert.equal(status, 201, body.message);
  return body.transaction;
};
