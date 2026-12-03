import express from "express";
import {createOrder, getOrders, updateOrderStatus, uploadPaymentProof} from "../controllers/ordersControllers";
import { auth, adminOnly } from "../middleware/authMiddleware";
import upload from "../middleware/imageMiddleware";

const router = express.Router();

// Customer dan admin yang sudah login
router.get("/", auth, getOrders);

// Customer membuat pesanan
router.post("/", auth, createOrder);

// Admin mengubah status pesanan
router.put("/:id/status", auth, adminOnly, updateOrderStatus);

// Customer mengunggah bukti pembayaran
router.post(
    "/:id/payment-proof",
    auth,
    upload.single("bukti_pembayaran"),
    uploadPaymentProof
);

export default router;