import express from "express";
import { getDashboard, getMonthly } from "../controllers/reportController.js";

const router = express.Router();

router.get("/dashboard", getDashboard);
router.get("/monthly", getMonthly);

export default router;
