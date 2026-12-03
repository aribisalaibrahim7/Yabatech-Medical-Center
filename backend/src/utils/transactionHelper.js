import mongoose from 'mongoose';
import { isMemoryMode } from '../config/db.js';

export async function withTransaction(workFn) {
  if (isMemoryMode()) {
    const session = { inMemory: true };
    return await workFn(session);
  }

  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    const result = await workFn(session);
    await session.commitTransaction();
    return result;
  } catch (error) {
    try {
      await session.abortTransaction();
    } catch (abortErr) {}
    throw error;
  } finally {
    session.endSession();
  }
}
