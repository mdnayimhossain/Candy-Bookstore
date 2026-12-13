import express from "express";
import {
    createOrder,
    getMyOrders,
    getOrderById,
    cancelOrder,
    getAllOrders,
    updateOrderStatus
} from "../controllers/orderController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/", createOrder);
router.get("/my-orders", getMyOrders);
router.get("/admin/all", authorize("admin"), getAllOrders);
router.patch("/admin/:id/status", authorize("admin"), updateOrderStatus);
router.patch("/:id/cancel", cancelOrder);
router.get("/:id", getOrderById);

export default router;
