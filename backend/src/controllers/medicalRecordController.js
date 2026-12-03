import { MedicalRecord } from '../models/index.js';
import { Patient } from '../models/index.js';
import { logAudit } from '../utils/auditLogger.js';

export async function createMedicalRecord(req, res) {
  try {
    const {
      patientId,
      reasonForVisit,
      vitalSigns,
      symptoms,
      diagnosis,
      treatmentPlan,
      prescriptions,
      labRequests,
      doctorNotes,
    } = req.body;

    if (!patientId || !reasonForVisit || !diagnosis) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'patientId, reasonForVisit, and diagnosis are required',
      });
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Patient not found',
      });
    }

    const record = new MedicalRecord({
      patient: patient._id,
      doctor: req.user?._id,
      visitDate: new Date(),
      reasonForVisit,
      vitalSigns: vitalSigns || {
        temperature: 36.8,
        bloodPressure: '120/80',
        pulseRate: 72,
        respiratoryRate: 16,
        oxygenSaturation: 98,
      },
      symptoms: Array.isArray(symptoms) ? symptoms : (symptoms ? [symptoms] : []),
      diagnosis,
      treatmentPlan: treatmentPlan || '',
      prescriptions: Array.isArray(prescriptions) ? prescriptions : [],
      labRequests: Array.isArray(labRequests) ? labRequests : [],
      doctorNotes: doctorNotes || '',
    });

    await record.save();

    await logAudit({
      action: 'CREATE_MEDICAL_RECORD',
      req,
      targetResource: 'MedicalRecord',
      resourceId: record._id,
      details: { patientId: patient.patientId, diagnosis },
    });

    return res.status(201).json({
      success: true,
      data: record,
      message: 'Clinical encounter logged successfully',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to create medical record: ' + err.message,
    });
  }
}
