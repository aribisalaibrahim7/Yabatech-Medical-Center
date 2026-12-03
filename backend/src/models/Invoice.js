import mongoose from 'mongoose';

export const invoiceStatuses = ['PENDING', 'CLEARED', 'CANCELLED'];
export const paymentMethods = ['CASH', 'CARD', 'INSURANCE', 'TRANSFER'];

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true,
  },
  admission: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admission',
  },
  encounterCategory: {
    type: String,
    required: [true, 'Encounter category is required'],
    trim: true,
  },
  amount: {
    type: Number,
    required: [true, 'Invoice amount is required'],
    min: 0,
  },
  status: {
    type: String,
    enum: invoiceStatuses,
    default: 'PENDING',
    index: true,
  },
  paymentMethod: {
    type: String,
    enum: paymentMethods,
  },
  paidAt: {
    type: Date,
  },
  settledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  notes: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

export const Invoice = mongoose.model('Invoice', invoiceSchema);
