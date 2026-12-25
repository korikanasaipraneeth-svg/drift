import mongoose from "mongoose";

const globalForMongoose = globalThis;

if (!globalForMongoose.__mongoose) {
  globalForMongoose.__mongoose = { conn: null, promise: null };
}

const cached = globalForMongoose.__mongoose;

export async function connectMongoDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not defined");
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    cached.promise = mongoose
      .connect(uri, opts)
      .then((m) => m)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export async function checkMongoHealth(timeoutMs = 3000) {
  const start = Date.now();
  try {
    await Promise.race([
      connectMongoDB().then((m) => m.connection.db.admin().ping()),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("MongoDB health check timeout")), timeoutMs)
      ),
    ]);
    return { status: "connected", latencyMs: Date.now() - start };
  } catch (error) {
    return {
      status: "error",
      latencyMs: Date.now() - start,
      error: error instanceof Error ? error.message : "Unknown MongoDB error",
    };
  }
}
