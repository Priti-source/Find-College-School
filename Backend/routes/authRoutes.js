import express from "express";
import { rateLimit } from "express-rate-limit";
import { login, register } from "../controllers/authController.js";

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Try again later." },
});

router.post("/register", register);
router.post("/login", login);

export default router;