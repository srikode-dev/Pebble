import express from "express";
import { createAccount, listAccounts, updateAccount } from "../controllers/accountController.js";
import checkId from "../middlewares/checkId.js";

const router = express.Router();
router.param("id", checkId);

router.get("/", listAccounts);
router.post("/", createAccount);
router.patch("/:id", updateAccount);

export default router;
