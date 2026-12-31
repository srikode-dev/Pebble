// pnpm backup - saves all data to pebble-api/backups. Keep these files private: they hold everyone's money data.
import { mkdir, writeFile } from "node:fs/promises";
import mongoose from "mongoose";
import connectDb from "../config/db.js";
import { countBackup, createBackup } from "../services/backupService.js";

await connectDb();
const text = await createBackup();
const folder = new URL("../../backups/", import.meta.url);
const fileName = `${mongoose.connection.name}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;

await mkdir(folder, { recursive: true });
await writeFile(new URL(fileName, folder), text, { flag: "wx" });
console.log(`Saved backups/${fileName}`);
console.table(countBackup(text));
await mongoose.disconnect();
