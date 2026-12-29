import express from "express";
import {
  createInstitution,
  deleteInstitution,
  getInstitution,
  getLocations,
  listInstitutions,
  updateInstitution,
} from "../controllers/institutionController.js";
import {
  createReview,
  getApplicationInfo,
  getFees,
  getOverview,
  getPhotos,
  getReviews,
  submitApplication,
} from "../controllers/institutionDetailsController.js";
import authenticate from "../middleware/authenticate.js";
import requireAdmin from "../middleware/requireAdmin.js";
import { createFeeCheckout } from "../controllers/paymentController.js";

const router = express.Router();

router.get("/locations", getLocations);
router.post("/", authenticate, requireAdmin, createInstitution);
router.put("/:id", authenticate, requireAdmin, updateInstitution);
router.delete("/:id", authenticate, requireAdmin, deleteInstitution);
router.get("/", listInstitutions);
router.get("/:id/overview", getOverview);
router.get("/:id/fees", getFees);
router.post("/:id/fees/:feeId/checkout", authenticate, createFeeCheckout);
router.get("/:id/photos", getPhotos);
router.get("/:id/reviews", getReviews);
router.post("/:id/reviews", authenticate, createReview);
router.get("/:id/apply", getApplicationInfo);
router.post("/:id/apply", authenticate, submitApplication);
router.get("/:id", getInstitution);

export default router;