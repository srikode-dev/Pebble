import express from "express";
import { createAccountKind, listAccountKinds, updateAccountKind } from "../controllers/accountKindController.js";
import checkId from "../middlewares/checkId.js";

const router = express.Router();
router.param("id", checkId);

router.get("/", listAccountKinds);
router.post("/", createAccountKind);
router.patch("/:id", updateAccountKind);

export default router;
