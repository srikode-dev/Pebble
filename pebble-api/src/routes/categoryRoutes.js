import express from "express";
import { createCategory, listCategories, updateCategory } from "../controllers/categoryController.js";
import checkId from "../middlewares/checkId.js";

const router = express.Router();
router.param("id", checkId);

router.get("/", listCategories);
router.post("/", createCategory);
router.patch("/:id", updateCategory);

export default router;
