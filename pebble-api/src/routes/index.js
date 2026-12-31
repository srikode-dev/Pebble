import express from "express";
import { hasOwnPassword, isAuthenticated } from "../middlewares/auth.js";
import authRoutes from "./authRoutes.js";

const router = express.Router();

router.use("/auth", authRoutes);

// Everything below needs a login and a password the person chose themselves
router.use(isAuthenticated, hasOwnPassword);

export default router;
