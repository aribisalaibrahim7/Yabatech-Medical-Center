import { Prescription, Patient } from '../models/index.js';
import { logAudit } from '../utils/auditLogger.js';

export async function getPrescriptions(req, res) {
  try {
    const { status, patientId } = req.query;
    const filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (patientId) filter.patient = patientId;

    const prescriptions = await Prescription.find(filter)
      .populate('patient')
      .populate('prescribingDoctor', 'fullName department')
      .populate('dispensedBy', 'fullName department')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: prescriptions,
      message: `Retrieved ${prescriptions.length} prescriptions`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to fetch prescriptions: ' + err.message,
    });
  }
}

export async function createPrescription(req, res) {
  try {
    const { patientId, medicationName, dosage, frequency, duration, notes } = req.body;

    if (!patientId || !medicationName || !dosage || !frequency || !duration) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Missing required prescription fields (patientId, medicationName, dosage, frequency, duration)',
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

    const count = await Prescription.countDocuments();
    const prescriptionNumber = `RX-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

    const prescription = await Prescription.create({
      prescriptionNumber,
      patient: patient._id,
      prescribingDoctor: req.user._id,
      medicationName,
      dosage,
      frequency,
      duration,
      notes,
      status: 'PENDING',
    });

    await logAudit({
      action: 'CREATE_PRESCRIPTION',
      req,
      targetResource: 'Prescription',
      resourceId: prescription._id,
      details: {
        prescriptionNumber,
        medicationName,
        patientId: patient.patientId,
      },
    });

    return res.status(201).json({
      success: true,
      data: prescription,
      message: `Prescription ${prescriptionNumber} created successfully`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to create prescription: ' + err.message,
    });
  }
}

export async function updatePrescriptionStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const prescription = await Prescription.findById(id);
    if (!prescription) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Prescription record not found',
      });
    }

    const previousStatus = prescription.status;
    const newStatus = status || (previousStatus === 'PENDING' ? 'DISPENSED' : 'PENDING');
    prescription.status = newStatus;

    if (newStatus === 'DISPENSED') {
      prescription.dispensedBy = req.user._id;
      prescription.dispensedAt = new Date();
    } else if (newStatus === 'PENDING') {
      prescription.dispensedBy = null;
      prescription.dispensedAt = null;
    }

    await prescription.save();

    await logAudit({
      action: 'UPDATE_PRESCRIPTION_STATUS',
      req,
      targetResource: 'Prescription',
      resourceId: prescription._id,
      details: {
        prescriptionNumber: prescription.prescriptionNumber,
        previousStatus,
        newStatus,
      },
    });

    return res.status(200).json({
      success: true,
      data: prescription,
      message: `Prescription status updated to ${newStatus}`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to update prescription: ' + err.message,
    });
  }
}
