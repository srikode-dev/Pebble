import express from "express";
import { addFriend, listFriends, resetFriendPassword, updateFriend } from "../controllers/friendController.js";
import { isOwner } from "../middlewares/auth.js";
import checkId from "../middlewares/checkId.js";

const router = express.Router();
router.use(isOwner);
router.param("id", checkId);

router.get("/", listFriends);
router.post("/", addFriend);
router.patch("/:id", updateFriend);
router.post("/:id/reset-password", resetFriendPassword);

export default router;
