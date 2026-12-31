import mongoose from "mongoose";
import ArchivedTransaction from "../models/ArchivedTransaction.js";
import Transaction from "../models/Transaction.js";
import httpError from "../utils/httpError.js";

/**
 * Moves one entry between the two collections, keeping its id and code.
 * Both steps happen together or not at all, so an entry is never lost and never in both places.
 */
const moveEntry = (from, to, userId, id, changeFields) =>
  mongoose.connection.transaction(async (session) => {
    const entry = await from.findOneAndDelete({ _id: id, userId }, { session }).lean();
    if (!entry) throw httpError(404, "Entry not found");
    await to.create([changeFields(entry)], { session });
  });

export const archiveEntry = (userId, id) =>
  moveEntry(Transaction, ArchivedTransaction, userId, id, (entry) => ({ ...entry, deletedAt: new Date() }));

export const restoreEntry = (userId, id) =>
  moveEntry(ArchivedTransaction, Transaction, userId, id, ({ deletedAt, ...entry }) => entry);
