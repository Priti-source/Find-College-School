import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    comment: { type: String, trim: true, maxlength: 2000, default: "" },
  },
  { timestamps: true },
);

reviewSchema.index({ institutionId: 1, userId: 1 }, { unique: true });
reviewSchema.index({ institutionId: 1, createdAt: -1 });

const Review = mongoose.model("Review", reviewSchema);

export default Review;