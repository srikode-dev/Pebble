import Category from "../models/Category.js";
import httpError from "../utils/httpError.js";
import { createCategorySchema, updateCategorySchema } from "../validators/moneyValidator.js";

/** GET /categories */
export const listCategories = async (req, res) => {
  const categories = await Category.find({ userId: req.user._id }).sort({ createdAt: 1, _id: 1 });
  res.json({ success: true, categories });
};

/** POST /categories */
export const createCategory = async (req, res) => {
  const data = createCategorySchema.parse(req.body);
  const category = await Category.create({ ...data, userId: req.user._id });
  res.status(201).json({ success: true, category });
};

/** PATCH /categories/:id - rename, change the limit, or archive */
export const updateCategory = async (req, res) => {
  const changes = updateCategorySchema.parse(req.body);
  const category = await Category.findOne({ _id: req.params.id, userId: req.user._id });
  if (!category) throw httpError(404, "Category not found");

  category.set(changes);
  await category.save();
  res.json({ success: true, category });
};
