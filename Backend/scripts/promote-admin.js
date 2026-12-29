import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/userModel.js";

const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  console.error("Usage: npm run promote-admin -- user@example.com");
  process.exit(1);
}

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is not configured in Backend/.env.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const result = await User.updateOne({ email }, { $set: { role: "admin" } });

  if (result.matchedCount === 0) {
    console.error(`No user found for ${email}. Register that account first, then run this command again.`);
    process.exitCode = 1;
  } else {
    console.log(`Administrator access enabled for ${email}. Sign out and sign in again to refresh the session.`);
  }
} catch (error) {
  console.error(`Could not promote administrator: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}