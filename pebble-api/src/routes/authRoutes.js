import express from "express";
import { changePassword, getMe, login, updateMe } from "../controllers/authController.js";
import { isAuthenticated } from "../middlewares/auth.js";
import { loginLimiter, passwordLimiter } from "../middlewares/rateLimiter.js";

const router = express.Router();

router.post("/login", loginLimiter, login);
router.get("/me", isAuthenticated, getMe);
router.patch("/me", isAuthenticated, updateMe);
router.post("/change-password", isAuthenticated, passwordLimiter, changePassword);

export default router;
