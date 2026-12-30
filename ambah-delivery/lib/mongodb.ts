import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache ?? {
  conn: null,
  promise: null,
};

global.mongooseCache = cached;

export function isMongoConfigured(): boolean {
  return Boolean(
    MONGODB_URI &&
      MONGODB_URI.startsWith("mongodb") &&
      !MONGODB_URI.includes("<username>")
  );
}

export async function connectToMongo(): Promise<typeof mongoose | null> {
  if (!isMongoConfigured() || !MONGODB_URI) {
    return null;
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, {
        bufferCommands: false,
      })
      .then((m) => m);
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    console.error("MongoDB connection error, falling back to local store:", err);
    return null;
  }

  return cached.conn;
}
