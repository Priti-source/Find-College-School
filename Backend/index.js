import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import institutionRoutes from "./routes/institutionRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import { stripeWebhook } from "./controllers/paymentController.js";

const app = express();
const port = Number(process.env.PORT) || 5000;
const mongoUri = process.env.MONGODB_URI;

app.use(cors());
app.post("/api/payments/webhook", express.raw({ type: "application/json" }), stripeWebhook);
app.use(express.json());
app.use("/api/health", healthRoutes);
app.use("/api/institutions", institutionRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/payments", paymentRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found." });
});

async function startServer() {
  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing. Add your Atlas connection string to Backend/.env.");
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set to a random value at least 32 characters long.");
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB Atlas");

  app.listen(port, () => {
    console.log(`Finding School and Colleges API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error(`Could not start the API: ${error.message}`);
  process.exit(1);
});