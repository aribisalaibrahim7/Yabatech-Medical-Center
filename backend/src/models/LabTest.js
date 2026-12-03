import mongoose from 'mongoose';

const labTestSchema = new mongoose.Schema(
  {
    labRequestNumber: {
      type: String,
      unique: true,
      required: true,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    testType: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'CANCELLED'],
      default: 'PENDING',
    },
    priority: {
      type: String,
      enum: ['ROUTINE', 'URGENT', 'STAT'],
      default: 'ROUTINE',
    },
    clinicalNotes: {
      type: String,
      default: '',
    },
    sampleCollectedAt: {
      type: Date,
      default: null,
    },
    resultSummary: {
      type: String,
      default: '',
    },
    resultNotes: {
      type: String,
      default: '',
    },
    reportedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export const LabTest = mongoose.model('LabTest', labTestSchema);
