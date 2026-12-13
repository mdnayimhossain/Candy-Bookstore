import express from "express";
import {
    register,
    login,
    getMe,
    updateProfile,
    changePassword,
    getAllUsers
} from "../controllers/authController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);
router.put("/change-password", protect, changePassword);
router.get("/users", protect, authorize("admin"), getAllUsers);

export default router;
