import mongoose from 'mongoose';

export const admissionTypes = ['EMERGENCY', 'ROUTINE', 'REFERRAL', 'SURGERY', 'OBSERVATION'];
export const admissionStatuses = ['ACTIVE', 'DISCHARGED'];

const admissionSchema = new mongoose.Schema({
  admissionNumber: {
    type: String,
    required: true,
    unique: true,
    index: true,
    match: /^ADM-\d{4}-\d{5}$/,
  },
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true,
  },
  admissionDate: {
    type: Date,
    default: Date.now,
  },
  reasonForAdmission: {
    type: String,
    required: [true, 'Reason for admission is required'],
    trim: true,
  },
  initialDiagnosis: {
    type: String,
    required: [true, 'Initial diagnosis is required'],
    trim: true,
  },
  admissionType: {
    type: String,
    enum: admissionTypes,
    default: 'ROUTINE',
  },
  attendingDoctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  attendingNurse: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  bed: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bed',
    required: true,
  },
  status: {
    type: String,
    enum: admissionStatuses,
    default: 'ACTIVE',
    index: true,
  },
}, {
  timestamps: true,
});

export const Admission = mongoose.model('Admission', admissionSchema);
