import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

/**
 * Connect to MongoDB Atlas.
 * In production, a missing or failed connection throws an error.
 * In development, if MONGODB_URI is not configured, the server falls back
 * to the built-in in-memory seed repository so local preview works without .env.
 */
export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  const isProduction = process.env.NODE_ENV === "production";

  if (!uri) {
    if (isProduction) {
      throw new Error(
        "MONGODB_URI is missing. Configure it in your environment variables.",
      );
    }
    console.warn(
      "[Database] MONGODB_URI is not set. Running in local In-Memory Preview mode with seed data.",
    );
    return;
  }

  mongoose.set("strictQuery", true);

  mongoose.connection.on("connected", () => {
    console.log("[Database] Connected to MongoDB.");
  });

  mongoose.connection.on("error", (error) => {
    console.error("[Database] MongoDB connection error:", error.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("[Database] MongoDB disconnected.");
  });

  try {
    console.log("[Database] Connecting to MongoDB Atlas...");

    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("[Database] Successfully connected to MongoDB Atlas.");
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[Database] Connection failed:", message);

    if (isProduction) {
      throw error;
    }
    console.warn("[Database] Falling back to local In-Memory Preview mode.");
  }
}

/**
 * Mongoose readyState:
 * 0 = disconnected
 * 1 = connected
 * 2 = connecting
 * 3 = disconnecting
 */
export function isDBConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
