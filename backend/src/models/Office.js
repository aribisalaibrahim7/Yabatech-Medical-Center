import mongoose from 'mongoose';

const officeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Office name is required'],
    unique: true,
    trim: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'LAB_STAFF', 'ACCOUNTANT'],
    required: [true, 'Office type is required'],
    default: 'DOCTOR',
  },
  department: {
    type: String,
    trim: true,
    required: [true, 'Department is required'],
  },
  location: {
    type: String,
    trim: true,
    default: '',
  },
  description: {
    type: String,
    trim: true,
    default: '',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

export const Office = mongoose.model('Office', officeSchema);
