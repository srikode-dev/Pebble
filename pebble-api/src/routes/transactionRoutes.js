import express from "express";
import {
  createTransaction,
  deleteTransaction,
  listArchive,
  listTransactions,
  restoreTransaction,
  updateTransaction,
} from "../controllers/transactionController.js";
import checkId from "../middlewares/checkId.js";

const router = express.Router();
router.param("id", checkId);

router.get("/", listTransactions);
router.get("/archive", listArchive);
router.post("/", createTransaction);
router.put("/:id", updateTransaction);
router.delete("/:id", deleteTransaction);
router.post("/:id/restore", restoreTransaction);

export default router;
