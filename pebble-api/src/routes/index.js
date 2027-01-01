import express from "express";
import { hasOwnPassword, isAuthenticated } from "../middlewares/auth.js";
import accountKindRoutes from "./accountKindRoutes.js";
import accountRoutes from "./accountRoutes.js";
import authRoutes from "./authRoutes.js";
import categoryRoutes from "./categoryRoutes.js";
import friendRoutes from "./friendRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import reportRoutes from "./reportRoutes.js";
import transactionRoutes from "./transactionRoutes.js";

const router = express.Router();

router.use("/auth", authRoutes);

// Everything below needs a login and a password the person chose themselves
router.use(isAuthenticated, hasOwnPassword);
router.use("/friends", friendRoutes);
router.use("/notifications", notificationRoutes);
router.use("/account-kinds", accountKindRoutes);
router.use("/accounts", accountRoutes);
router.use("/categories", categoryRoutes);
router.use("/transactions", transactionRoutes);
router.use("/reports", reportRoutes);

export default router;
