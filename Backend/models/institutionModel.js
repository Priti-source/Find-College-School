import mongoose from "mongoose";

const institutionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, required: true, enum: ["school", "college"] },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    board: { type: String, trim: true },
    affiliation: { type: String, trim: true },
    levels: [{ type: String, trim: true }],
    courses: [{ type: String, trim: true }],
    overview: {
      description: { type: String, trim: true, maxlength: 5000 },
      address: { type: String, trim: true },
      website: { type: String, trim: true },
      phone: { type: String, trim: true },
      establishedYear: { type: Number, min: 1800, max: 2100 },
    },
    fees: [
      {
        program: { type: String, trim: true },
        academicYear: { type: String, trim: true },
        tuition: { type: Number, min: 0 },
        otherCharges: { type: Number, min: 0, default: 0 },
        currency: { type: String, trim: true, default: "INR" },
        frequency: {
          type: String,
          enum: ["annual", "semester", "monthly", "one-time", "other"],
          default: "annual",
        },
        notes: { type: String, trim: true },
      },
    ],
    isActive: { type: Boolean, default: true },
    photos: [
      {
        url: { type: String, required: true, trim: true },
        caption: { type: String, trim: true },
        category: { type: String, trim: true },
      },
    ],
    application: {
      open: { type: Boolean, default: true },
      startDate: { type: Date },
      endDate: { type: Date },
      instructions: { type: String, trim: true },
      requiredDocuments: [{ type: String, trim: true }],
    },
  },
  { timestamps: true },
);

institutionSchema.index({ name: 1 });

const Institution = mongoose.model("Institution", institutionSchema);

export async function createInstitution(fields) {
  return Institution.create(fields);
}

export async function updateInstitutionById(id, fields) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Institution.findOneAndUpdate(
    { _id: id, isActive: { $ne: false } },
    { $set: fields },
    { new: true, runValidators: true },
  ).lean();
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function searchInstitutions({ query, state, city, type, course, limit, offset }) {
  const filter = { isActive: { $ne: false } };

  if (query) {
    const searchRegex = new RegExp(escapeRegex(query), "i");
    filter.$or = [
      { name: searchRegex },
      { type: searchRegex },
      { city: searchRegex },
      { state: searchRegex },
      { board: searchRegex },
      { affiliation: searchRegex },
      { levels: searchRegex },
      { courses: searchRegex },
    ];
  }

  if (state) filter.state = new RegExp(`^${escapeRegex(state)}$`, "i");
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, "i");
  if (type) filter.type = type;
  if (course) filter.courses = new RegExp(escapeRegex(course), "i");

  const [total, results] = await Promise.all([
    Institution.countDocuments(filter),
    Institution.find(filter).sort({ name: 1 }).skip(offset).limit(limit).lean(),
  ]);

  return { total, results };
}

export async function getInstitutionById(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Institution.findOne({ _id: id, isActive: { $ne: false } }).lean();
}

export async function deactivateInstitution(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Institution.findOneAndUpdate(
    { _id: id, isActive: { $ne: false } },
    { $set: { isActive: false } },
    { new: true },
  ).lean();
}

export async function getLocations() {
  const locations = await Institution.aggregate([
    { $match: { isActive: { $ne: false } } },
    { $group: { _id: "$state", cities: { $addToSet: "$city" } } },
    { $sort: { _id: 1 } },
  ]);

  return locations.map(({ _id: state, cities }) => ({
    state,
    cities: cities.sort(),
  }));
}