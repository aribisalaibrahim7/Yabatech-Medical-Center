import mongoose from 'mongoose';

export const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const genotypes = ['AA', 'AS', 'SS', 'AC', 'SC'];
export const patientStatuses = ['OUTPATIENT', 'ADMITTED', 'DISCHARGED', 'TRANSFERRED', 'EMERGENCY'];
export const cardStatuses = ['ACTIVE', 'LOST', 'REPLACED', 'DEACTIVATED'];

const patientSchema = new mongoose.Schema({
  patientId: {
    type: String,
    required: true,
    unique: true,
    index: true,
    match: /^HOSP-\d{4}-\d{5}$/,
  },
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    index: true,
  },
  photoUrl: {
    type: String,
    default: '',
  },
  dob: {
    type: Date,
    required: [true, 'Date of birth is required'],
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: true,
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    index: true,
    trim: true,
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
  },
  address: {
    type: String,
    trim: true,
  },
  emergencyContact: {
    name: { type: String, trim: true, default: '' },
    relationship: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
  },
  bloodGroup: {
    type: String,
    enum: bloodGroups,
    required: true,
  },
  genotype: {
    type: String,
    enum: genotypes,
    required: true,
  },
  allergies: [{
    type: String,
    trim: true,
  }],
  existingConditions: [{
    type: String,
    trim: true,
  }],
  currentStatus: {
    type: String,
    enum: patientStatuses,
    default: 'OUTPATIENT',
    index: true,
  },
  cardStatus: {
    type: String,
    enum: cardStatuses,
    default: 'ACTIVE',
  },
  officeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Office',
    default: null,
    index: true,
  },
  officeName: {
    type: String,
    trim: true,
    default: '',
  },
  officeLocation: {
    type: String,
    trim: true,
    default: '',
  },
  qrCodeData: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
}, {
  timestamps: true,
});

export const Patient = mongoose.model('Patient', patientSchema);
