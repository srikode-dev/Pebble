import express from "express";
import { sendTestNotification, subscribe, unsubscribe } from "../controllers/notificationController.js";

const router = express.Router();

router.post("/subscribe", subscribe);
router.delete("/subscribe", unsubscribe);
router.post("/test", sendTestNotification);

export default router;
