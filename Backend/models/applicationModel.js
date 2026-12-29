import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    program: { type: String, required: true, trim: true, maxlength: 150 },
    programKey: { type: String, required: true, lowercase: true, trim: true },
    academicYear: { type: String, required: true, trim: true, maxlength: 20 },
    message: { type: String, trim: true, maxlength: 2000, default: "" },
    status: {
      type: String,
      enum: ["submitted", "under-review", "accepted", "rejected"],
      default: "submitted",
    },
  },
  { timestamps: true },
);

applicationSchema.index(
  { institutionId: 1, userId: 1, programKey: 1, academicYear: 1 },
  { unique: true },
);

const Application = mongoose.model("Application", applicationSchema);

export default Application;