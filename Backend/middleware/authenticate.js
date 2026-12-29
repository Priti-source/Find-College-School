import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

export default async function authenticate(req, res, next) {
  const authorization = req.get("authorization") ?? "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Sign in to continue." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select("fullName email role");

    if (!user) {
      return res.status(401).json({ error: "Your session is no longer valid. Sign in again." });
    }

    req.authUser = user;
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session. Sign in again." });
  }
}