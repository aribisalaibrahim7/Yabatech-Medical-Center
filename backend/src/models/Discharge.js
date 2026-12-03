import mongoose from 'mongoose';

export const dischargeConditions = ['RECOVERED', 'IMPROVED', 'TRANSFERRED', 'AGAINST_MEDICAL_ADVICE', 'DECEASED'];
export const billingStatuses = ['PENDING', 'CLEARED'];

const dischargeSchema = new mongoose.Schema({
  admission: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admission',
    required: true,
    unique: true,
  },
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true,
  },
  dischargeDate: {
    type: Date,
    default: Date.now,
  },
  finalDiagnosis: {
    type: String,
    required: [true, 'Final diagnosis is required'],
    trim: true,
  },
  treatmentSummary: {
    type: String,
    required: [true, 'Treatment summary is required'],
    trim: true,
  },
  dischargeCondition: {
    type: String,
    enum: dischargeConditions,
    required: true,
  },
  dischargingDoctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  prescribedMedications: [{
    type: String,
    trim: true,
  }],
  billingStatus: {
    type: String,
    enum: billingStatuses,
    default: 'PENDING',
  },
}, {
  timestamps: true,
});

export const Discharge = mongoose.model('Discharge', dischargeSchema);
