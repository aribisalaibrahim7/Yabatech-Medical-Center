import crypto from 'crypto';
import { Counter } from '../models/index.js';

export async function generatePatientId(session = null) {
  const currentYear = new Date().getFullYear();
  const counterKey = `patient_${currentYear}`;

  const counter = await Counter.findByIdAndUpdate(
    counterKey,
    { $inc: { seq: 1 } },
    { new: true, upsert: true, session }
  );

  const paddedSeq = String(counter.seq).padStart(5, '0');
  return `HOSP-${currentYear}-${paddedSeq}`;
}

export async function generateAdmissionNumber(session = null) {
  const currentYear = new Date().getFullYear();
  const counterKey = `admission_${currentYear}`;

  const counter = await Counter.findByIdAndUpdate(
    counterKey,
    { $inc: { seq: 1 } },
    { new: true, upsert: true, session }
  );

  const paddedSeq = String(counter.seq).padStart(5, '0');
  return `ADM-${currentYear}-${paddedSeq}`;
}

export async function generatePrescriptionNumber(session = null) {
  const currentYear = new Date().getFullYear();
  const counterKey = `prescription_${currentYear}`;

  const counter = await Counter.findByIdAndUpdate(
    counterKey,
    { $inc: { seq: 1 } },
    { new: true, upsert: true, session }
  );

  const paddedSeq = String(counter.seq).padStart(5, '0');
  return `RX-${currentYear}-${paddedSeq}`;
}

export async function generateInvoiceNumber(session = null) {
  const currentYear = new Date().getFullYear();
  const counterKey = `invoice_${currentYear}`;

  const counter = await Counter.findByIdAndUpdate(
    counterKey,
    { $inc: { seq: 1 } },
    { new: true, upsert: true, session }
  );

  const paddedSeq = String(counter.seq).padStart(5, '0');
  return `INV-${currentYear}-${paddedSeq}`;
}

export async function generateLabRequestNumber(session = null) {
  const currentYear = new Date().getFullYear();
  const counterKey = `lab_${currentYear}`;

  const counter = await Counter.findByIdAndUpdate(
    counterKey,
    { $inc: { seq: 1 } },
    { new: true, upsert: true, session }
  );

  const paddedSeq = String(counter.seq).padStart(5, '0');
  return `LAB-${currentYear}-${paddedSeq}`;
}

export function generateQrCodeData(patientId) {
  const secret = process.env.QR_HASH_SALT || 'ehr_hms_clinical_qr_salt_secret_2026';
  const timestamp = Date.now();
  const randomEntropy = crypto.randomBytes(8).toString('hex');
  const rawPayload = `${patientId}:${timestamp}:${randomEntropy}:${secret}`;
  return crypto.createHash('sha256').update(rawPayload).digest('hex');
}
