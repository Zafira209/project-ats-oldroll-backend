import express from "express";
import {getProducts, getProductById, createProduct, updateProduct, deleteProduct} from "../controllers/productControllers";
import { auth, adminOnly } from "../middleware/authMiddleware";
import upload from "../middleware/imageMiddleware";

const router = express.Router();

router.get("/", getProducts);
router.get("/:id", getProductById);

router.post("/", auth, adminOnly, upload.single("gambar"), createProduct);
router.put("/:id", auth, adminOnly, upload.single("gambar"), updateProduct);
router.delete("/:id", auth, adminOnly, deleteProduct);

export default router;