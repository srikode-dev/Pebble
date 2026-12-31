import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import mongoose from "mongoose";
import { createBackup, restoreBackup } from "../../src/services/backupService.js";
import { today } from "../../src/utils/dateHelper.js";
import { addAccount, addEntry, addPerson, call, findCategory, PASSWORD, startTestApp, stopTestApp } from "./testApp.js";

before(startTestApp);
after(stopTestApp);

test("a backup brings everything back, but only into an empty database", async () => {
  const { email, token } = await addPerson("Asha", "owner");
  const accountId = await addAccount(token, { name: "Salary", type: "daily", openingBalance: 200050, openingDate: today() });
  const entry = { type: "expense", amount: 1555, accountId, categoryId: await findCategory(token, "Food"), date: today() };
  await addEntry(token, entry);
  const deleted = await addEntry(token, entry);
  await call("DELETE", `/transactions/${deleted._id}`, { token });

  const read = () => Promise.all(["/accounts", "/transactions", "/transactions/archive"].map((path) => call("GET", path, { token })));
  const earlier = await read();
  const backup = await createBackup();

  await assert.rejects(restoreBackup(backup), /not empty/);
  await assert.rejects(restoreBackup('{"app":"pebble","data":{}}'), /not a complete/);
  assert.deepEqual(await read(), earlier);

  // Lose everything, then restore. testApp.js made sure this is the temporary database.
  for (const model of Object.values(mongoose.models)) await model.deleteMany({});
  await restoreBackup(backup);

  assert.deepEqual(await read(), earlier);
  assert.equal((await call("POST", "/auth/login", { body: { email, password: PASSWORD } })).status, 200);
  assert.equal((await addEntry(token, entry)).code, "tran-food-003"); // the numbering goes on where it stopped
});
