import {
  createInstitution as saveInstitution,
  deactivateInstitution as hideInstitution,
  getInstitutionById,
  getLocations as findLocations,
  searchInstitutions,
  updateInstitutionById,
} from "../models/institutionModel.js";

export function getHealth(req, res) {
  res.json({ status: "ok" });
}

export async function getLocations(req, res) {
  res.json({ locations: await findLocations() });
}

export async function listInstitutions(req, res) {
  const query = String(req.query.search ?? req.query.q ?? "").trim().toLowerCase();
  const state = String(req.query.state ?? "").trim().toLowerCase();
  const city = String(req.query.city ?? "").trim().toLowerCase();
  const type = String(req.query.type ?? "").trim().toLowerCase();
  const course = String(req.query.course ?? "").trim().toLowerCase();
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const offset = Math.max(Number.parseInt(req.query.offset, 10) || 0, 0);
  const { total, results } = await searchInstitutions({
    query,
    state,
    city,
    type,
    course,
    limit,
    offset,
  });

  res.json({ total, limit, offset, results });
}

export async function getInstitution(req, res) {
  const institution = await getInstitutionById(req.params.id);

  if (!institution) {
    return res.status(404).json({ error: "Institution not found." });
  }

  res.json({ institution });
}

export async function createInstitution(req, res) {
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const type = typeof body.type === "string" ? body.type.trim().toLowerCase() : "";
  const city = typeof body.city === "string" ? body.city.trim() : "";
  const state = typeof body.state === "string" ? body.state.trim() : "";

  if (!name || !city || !state || !["school", "college"].includes(type)) {
    return res.status(400).json({
      error: "Name, city, state, and type (school or college) are required.",
    });
  }

  const fields = {
    name,
    type,
    city,
    state,
    board: body.board,
    affiliation: body.affiliation,
    levels: body.levels,
    courses: body.courses,
    overview: body.overview,
    fees: body.fees,
    photos: body.photos,
    application: body.application,
  };

  try {
    const institution = await saveInstitution(fields);
    return res.status(201).json({ institution });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ error: error.message });
    }
    console.error("Institution creation failed:", error.message);
    return res.status(500).json({ error: "Unable to create institution right now." });
  }
}

export async function updateInstitution(req, res) {
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const type = typeof body.type === "string" ? body.type.trim().toLowerCase() : "";
  const city = typeof body.city === "string" ? body.city.trim() : "";
  const state = typeof body.state === "string" ? body.state.trim() : "";

  if (!name || !city || !state || !["school", "college"].includes(type)) {
    return res.status(400).json({
      error: "Name, city, state, and type (school or college) are required.",
    });
  }

  const fields = {
    name,
    type,
    city,
    state,
    board: body.board,
    affiliation: body.affiliation,
    levels: body.levels,
    courses: body.courses,
    overview: body.overview,
    fees: body.fees,
    photos: body.photos,
    application: body.application,
  };

  try {
    const institution = await updateInstitutionById(req.params.id, fields);
    if (!institution) return res.status(404).json({ error: "Institution not found." });
    return res.json({ institution });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ error: error.message });
    }
    console.error("Institution update failed:", error.message);
    return res.status(500).json({ error: "Unable to update institution right now." });
  }
}

export async function deleteInstitution(req, res) {
  try {
    const institution = await hideInstitution(req.params.id);
    if (!institution) {
      return res.status(404).json({ error: "Institution not found or already removed." });
    }

    return res.json({ message: "Institution removed from the public directory." });
  } catch (error) {
    console.error("Institution removal failed:", error.message);
    return res.status(500).json({ error: "Unable to remove institution right now." });
  }
}
