import express from "express";
import {getCategories, createCategory, updateCategory, deleteCategory} from "../controllers/categoriesControllers";
import { auth, adminOnly } from "../middleware/authMiddleware";

const router = express.Router();

router.get("/", getCategories);

router.post("/", auth, adminOnly, createCategory);
router.put("/:id", auth, adminOnly, updateCategory);
router.delete("/:id", auth, adminOnly, deleteCategory);

export default router;