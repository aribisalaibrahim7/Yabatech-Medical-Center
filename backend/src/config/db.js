import mongoose from 'mongoose';

let memoryMode = false;

export function isMemoryMode() {
  return memoryMode;
}

export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (mongoUri) {
    try {
      if (/<[^>]+>/.test(mongoUri)) {
        throw new Error('MONGODB_URI still contains a placeholder value such as <db_password>');
      }

      console.log('Connecting to configured MongoDB URI.');
      const conn = await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
      console.log(`MongoDB connected successfully: ${conn.connection.host}`);
      memoryMode = false;
      return conn;
    } catch (err) {
      if (process.env.ALLOW_MEMORY_FALLBACK !== 'true') {
        console.error(`❌ Critical Database Error: Failed to connect to configured MongoDB: ${err.message}`);
        throw new Error(`Failed to connect to configured MongoDB: ${err.message}. To prevent accidental medical data loss, silent fallback to volatile in-memory storage is disabled. Explicitly set ALLOW_MEMORY_FALLBACK=true to override.`);
      }
      console.warn(`⚠️ WARNING: Could not connect to MongoDB (${err.message}). ALLOW_MEMORY_FALLBACK=true is set; falling back to volatile in-memory engine.`);
    }
  } else if (process.env.NODE_ENV === 'production' && process.env.ALLOW_MEMORY_DB !== 'true') {
    throw new Error('FATAL CONFIGURATION ERROR: MONGODB_URI must be provided in production to ensure clinical data persistence! Set ALLOW_MEMORY_DB=true if you explicitly intend to run an ephemeral instance.');
  }

  // Pure in-memory engine fallback with clear explicit warning
  console.warn('⚠️ NOTICE: EHR-HMS is running on In-Memory Storage. Data will NOT persist across server restarts. Set MONGODB_URI for persistent storage.');
  console.log('⚡ Running on EHR-HMS High-Performance In-Memory Medical Engine (Zero External Dependencies, Atomic Mutex Enabled)');
  memoryMode = true;
  return null;
}

export async function disconnectDB() {
  if (!memoryMode && mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
