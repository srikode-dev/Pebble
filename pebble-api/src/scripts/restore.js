// pnpm restore backups/FILE.json - puts a backup into the EMPTY database that MONGO_URI points to
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import connectDb from "../config/db.js";
import { countBackup, restoreBackup } from "../services/backupService.js";

const file = process.argv[2];
if (!file) {
  console.error("Say which file: pnpm restore backups/FILE.json");
  process.exit(1);
}

const text = await readFile(file, "utf8");
await connectDb();
try {
  await restoreBackup(text);
  console.log(`Restored into ${mongoose.connection.name}`);
  console.table(countBackup(text));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
await mongoose.disconnect();
