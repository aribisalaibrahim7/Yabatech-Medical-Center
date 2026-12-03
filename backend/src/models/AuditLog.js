import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  username: {
    type: String,
    trim: true,
  },
  role: {
    type: String,
    trim: true,
  },
  targetResource: {
    type: String,
    trim: true,
  },
  resourceId: {
    type: String,
    trim: true,
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  ipAddress: {
    type: String,
    trim: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
