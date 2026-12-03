import mongoose from 'mongoose';

export const bedStatuses = ['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE'];

const bedSchema = new mongoose.Schema({
  bedNumber: {
    type: String,
    required: [true, 'Bed number is required'],
    trim: true,
  },
  ward: {
    type: String,
    required: [true, 'Ward is required'],
    trim: true,
  },
  roomNumber: {
    type: String,
    required: [true, 'Room number is required'],
    trim: true,
  },
  status: {
    type: String,
    enum: bedStatuses,
    default: 'AVAILABLE',
    index: true,
  },
  currentAdmission: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admission',
    default: null,
  },
}, {
  timestamps: true,
});

bedSchema.index({ ward: 1, roomNumber: 1, bedNumber: 1 }, { unique: true });

export const Bed = mongoose.model('Bed', bedSchema);
