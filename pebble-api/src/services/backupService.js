import mongoose from "mongoose";
import Account from "../models/Account.js";
import AccountKind from "../models/AccountKind.js";
import ArchivedTransaction from "../models/ArchivedTransaction.js";
import Category from "../models/Category.js";
import Counter from "../models/Counter.js";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";

const { EJSON } = mongoose.mongo.BSON; // like JSON, but keeps ids and dates exact
const MODELS = { User, AccountKind, Account, Category, Transaction, ArchivedTransaction, Counter };

/** All data as text. Read in one transaction, so an entry saved meanwhile can't make it inconsistent. */
export const createBackup = async () => {
  const data = {};
  await mongoose.connection.transaction(
    async (session) => {
      for (const [name, model] of Object.entries(MODELS)) data[name] = await model.collection.find({}, { session }).toArray();
    },
    { readConcern: { level: "snapshot" } }
  );
  return EJSON.stringify({ app: "pebble", createdAt: new Date(), data }, { relaxed: false });
};

/** Puts a backup into an EMPTY database. Never overwrites or mixes with existing data. */
export const restoreBackup = async (text) => {
  const { app, data } = EJSON.parse(text, { relaxed: false });
  const isComplete = app === "pebble" && Object.keys(MODELS).every((name) => Array.isArray(data?.[name]));
  if (!isComplete) throw new Error("This is not a complete Pebble backup");

  for (const model of Object.values(MODELS)) {
    if (await model.estimatedDocumentCount()) throw new Error("This database is not empty. Nothing was changed.");
    await model.init(); // unique rules first
  }

  await mongoose.connection.transaction(async (session) => {
    for (const [name, model] of Object.entries(MODELS)) {
      if (data[name].length) await model.collection.insertMany(data[name], { session });
    }
  });
};

/** { User: 3, Account: 7, ... } */
export const countBackup = (text) =>
  Object.fromEntries(Object.entries(EJSON.parse(text).data).map(([name, items]) => [name, items.length]));
