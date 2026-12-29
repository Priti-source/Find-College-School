export default function requireAdmin(req, res, next) {
  if (req.authUser?.role !== "admin") {
    return res.status(403).json({ error: "Administrator access is required." });
  }

  return next();
}