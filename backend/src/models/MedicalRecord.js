import mongoose from 'mongoose';

const medicalRecordSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true,
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  visitDate: {
    type: Date,
    default: Date.now,
    index: true,
  },
  reasonForVisit: {
    type: String,
    required: [true, 'Reason for visit is required'],
    trim: true,
  },
  vitalSigns: {
    temperature: { type: Number, default: 36.8 },
    bloodPressure: { type: String, trim: true, default: '120/80' },
    pulseRate: { type: Number, default: 72 },
    respiratoryRate: { type: Number, default: 16 },
    oxygenSaturation: { type: Number, default: 98 },
  },
  symptoms: [{
    type: String,
    trim: true,
  }],
  diagnosis: {
    type: String,
    required: [true, 'Diagnosis is required'],
    trim: true,
  },
  treatmentPlan: {
    type: String,
    trim: true,
  },
  prescriptions: [{
    medicineName: { type: String, required: true, trim: true },
    dosage: { type: String, trim: true },
    frequency: { type: String, trim: true },
    duration: { type: String, trim: true },
  }],
  labRequests: [{
    type: String,
    trim: true,
  }],
  doctorNotes: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

export const MedicalRecord = mongoose.model('MedicalRecord', medicalRecordSchema);
