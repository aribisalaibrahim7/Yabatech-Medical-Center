import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const userRoles = [
  'ADMIN',
  'DOCTOR',
  'NURSE',
  'RECEPTIONIST',
  'PHARMACIST',
  'LAB_STAFF',
  'ACCOUNTANT',
  'PATIENT'
];

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    index: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
  },
  passwordHash: {
    type: String,
    required: [true, 'Password hash is required'],
  },
  role: {
    type: String,
    enum: userRoles,
    required: [true, 'Role is required'],
    default: 'PATIENT',
    index: true,
  },
  associatedId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'associatedModel',
    default: null,
  },
  associatedModel: {
    type: String,
    enum: ['Patient', 'User', null],
    default: null,
  },
  fullName: {
    type: String,
    trim: true,
    required: true,
  },
  title: {
    type: String,
    trim: true,
    default: '',
  },
  department: {
    type: String,
    trim: true,
    default: 'General',
  },
  officeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Office',
    default: null,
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
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

export const User = mongoose.model('User', userSchema);
