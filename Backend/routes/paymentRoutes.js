import express from "express";
import { getCheckoutStatus } from "../controllers/paymentController.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();

router.get("/:sessionId", authenticate, getCheckoutStatus);

export default router;