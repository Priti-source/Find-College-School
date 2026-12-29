import Application from "../models/applicationModel.js";
import Review from "../models/reviewModel.js";
import { getInstitutionById } from "../models/institutionModel.js";

async function findInstitution(id) {
  const institution = await getInstitutionById(id);
  return institution;
}

export async function getOverview(req, res) {
  const institution = await findInstitution(req.params.id);
  if (!institution) return res.status(404).json({ error: "Institution not found." });

  res.json({ institutionId: institution._id, overview: institution.overview ?? {} });
}

export async function getFees(req, res) {
  const institution = await findInstitution(req.params.id);
  if (!institution) return res.status(404).json({ error: "Institution not found." });

  res.json({ institutionId: institution._id, fees: institution.fees ?? [] });
}

export async function getPhotos(req, res) {
  const institution = await findInstitution(req.params.id);
  if (!institution) return res.status(404).json({ error: "Institution not found." });

  res.json({ institutionId: institution._id, photos: institution.photos ?? [] });
}

export async function getReviews(req, res) {
  const institution = await findInstitution(req.params.id);
  if (!institution) return res.status(404).json({ error: "Institution not found." });

  const [reviews, summary] = await Promise.all([
    Review.find({ institutionId: institution._id })
      .sort({ createdAt: -1 })
      .populate("userId", "fullName")
      .lean(),
    Review.aggregate([
      { $match: { institutionId: institution._id } },
      { $group: { _id: null, averageRating: { $avg: "$rating" }, total: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    institutionId: institution._id,
    averageRating: summary[0]?.averageRating ?? 0,
    total: summary[0]?.total ?? 0,
    reviews: reviews.map((review) => ({
      id: review._id,
      rating: review.rating,
      comment: review.comment,
      reviewer: review.userId?.fullName ?? "Former user",
      createdAt: review.createdAt,
    })),
  });
}

export async function createReview(req, res) {
  const institution = await findInstitution(req.params.id);
  if (!institution) return res.status(404).json({ error: "Institution not found." });

  const rating = Number(req.body?.rating);
  const comment = typeof req.body?.comment === "string" ? req.body.comment.trim() : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 2000) {
    return res.status(400).json({ error: "Rating must be 1-5 and comment must be 2000 characters or fewer." });
  }

  try {
    const review = await Review.create({
      institutionId: institution._id,
      userId: req.authUser._id,
      rating,
      comment,
    });
    return res.status(201).json({
      review: {
        id: review._id,
        rating: review.rating,
        comment: review.comment,
        reviewer: req.authUser.fullName,
        createdAt: review.createdAt,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "You have already reviewed this institution." });
    }
    throw error;
  }
}

export async function getApplicationInfo(req, res) {
  const institution = await findInstitution(req.params.id);
  if (!institution) return res.status(404).json({ error: "Institution not found." });

  res.json({
    institutionId: institution._id,
    application: institution.application ?? { open: true, requiredDocuments: [] },
  });
}

export async function submitApplication(req, res) {
  const institution = await findInstitution(req.params.id);
  if (!institution) return res.status(404).json({ error: "Institution not found." });

  const applicationInfo = institution.application ?? { open: true };
  const now = new Date();
  if (
    !applicationInfo.open ||
    (applicationInfo.startDate && now < new Date(applicationInfo.startDate)) ||
    (applicationInfo.endDate && now > new Date(applicationInfo.endDate))
  ) {
    return res.status(409).json({ error: "Applications are currently closed." });
  }

  const program = typeof req.body?.program === "string" ? req.body.program.trim() : "";
  const academicYear = typeof req.body?.academicYear === "string" ? req.body.academicYear.trim() : "";
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!program || program.length > 150 || !academicYear || academicYear.length > 20 || message.length > 2000) {
    return res.status(400).json({ error: "Provide a program, academic year, and a message no longer than 2000 characters." });
  }

  try {
    const application = await Application.create({
      institutionId: institution._id,
      userId: req.authUser._id,
      program,
      programKey: program.toLowerCase(),
      academicYear,
      message,
    });

    return res.status(201).json({
      application: {
        id: application._id,
        institutionId: application.institutionId,
        program: application.program,
        academicYear: application.academicYear,
        status: application.status,
        createdAt: application.createdAt,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "You already applied for this program and academic year." });
    }
    throw error;
  }
}