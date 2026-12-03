import { Admission } from '../models/index.js';
import { Bed } from '../models/index.js';
import { Patient } from '../models/index.js';
import { Discharge } from '../models/index.js';
import { withTransaction } from '../utils/transactionHelper.js';
import { generateAdmissionNumber } from '../utils/idGenerator.js';
import { logAudit } from '../utils/auditLogger.js';

export async function admitPatient(req, res) {
  try {
    const {
      patientId,
      bedId,
      reasonForAdmission,
      initialDiagnosis,
      admissionType = 'ROUTINE',
      attendingDoctorId,
      attendingNurseId,
    } = req.body;

    if (!patientId || !bedId || !reasonForAdmission || !initialDiagnosis || !attendingDoctorId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Missing required admission parameters (patientId, bedId, reasonForAdmission, initialDiagnosis, attendingDoctorId)',
      });
    }

    const result = await withTransaction(async (session) => {
      const bed = await Bed.findOne({ _id: bedId }).session(session);
      if (!bed) {
        const error = new Error('Selected Bed does not exist');
        error.statusCode = 404;
        throw error;
      }

      if (bed.status !== 'AVAILABLE') {
        const error = new Error(`Bed ${bed.bedNumber} in ${bed.ward} is currently ${bed.status}. Double-booking mutex prevented admission.`);
        error.statusCode = 409;
        throw error;
      }

      const patient = await Patient.findById(patientId).session(session);
      if (!patient) {
        const error = new Error('Patient not found');
        error.statusCode = 404;
        throw error;
      }

      if (patient.currentStatus === 'ADMITTED') {
        const error = new Error(`Patient ${patient.fullName} (${patient.patientId}) already has an active admission.`);
        error.statusCode = 400;
        throw error;
      }

      const admissionNumber = await generateAdmissionNumber(session);

      const admission = new Admission({
        admissionNumber,
        patient: patient._id,
        bed: bed._id,
        reasonForAdmission,
        initialDiagnosis,
        admissionType,
        attendingDoctor: attendingDoctorId,
        attendingNurse: attendingNurseId || null,
        status: 'ACTIVE',
        admissionDate: new Date(),
      });

      if (session) {
        await admission.save({ session });
      } else {
        await admission.save();
      }

      const updatedBed = await Bed.findOneAndUpdate(
        { _id: bed._id, status: 'AVAILABLE' },
        { status: 'OCCUPIED', currentAdmission: admission._id },
        { new: true, session }
      );

      if (!updatedBed) {
        const error = new Error(`Mutex Collision: Bed ${bed.bedNumber} was claimed by a concurrent request.`);
        error.statusCode = 409;
        throw error;
      }

      patient.currentStatus = 'ADMITTED';
      if (session) {
        await patient.save({ session });
      } else {
        await patient.save();
      }

      await logAudit({
        action: 'ADMIT_PATIENT',
        req,
        targetResource: 'Admission',
        resourceId: admission._id,
        details: {
          admissionNumber,
          patientId: patient.patientId,
          bedNumber: bed.bedNumber,
          ward: bed.ward,
          admissionType,
        },
        session,
      });

      return { admission, bed: updatedBed, patient };
    });

    return res.status(201).json({
      success: true,
      data: result,
      message: `Patient admitted successfully to ${result.bed.ward} Bed ${result.bed.bedNumber} (${result.admission.admissionNumber})`,
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      data: null,
      message: err.message,
    });
  }
}

export async function dischargePatient(req, res) {
  try {
    const {
      admissionId,
      finalDiagnosis,
      treatmentSummary,
      dischargeCondition = 'RECOVERED',
      prescribedMedications = [],
      billingStatus = 'PENDING',
    } = req.body;

    if (!admissionId || !finalDiagnosis || !treatmentSummary) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Missing required discharge parameters (admissionId, finalDiagnosis, treatmentSummary)',
      });
    }

    const dischargingDoctorId = req.user?._id;
    if (!dischargingDoctorId) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Doctor ID required for discharge authorization',
      });
    }

    const result = await withTransaction(async (session) => {
      const admission = await Admission.findOne({
        _id: admissionId,
        status: 'ACTIVE',
      }).session(session);

      if (!admission) {
        const error = new Error('Active admission record not found for the given ID');
        error.statusCode = 404;
        throw error;
      }

      const discharge = new Discharge({
        admission: admission._id,
        patient: admission.patient,
        dischargeDate: new Date(),
        finalDiagnosis,
        treatmentSummary,
        dischargeCondition,
        dischargingDoctor: dischargingDoctorId,
        prescribedMedications: Array.isArray(prescribedMedications) ? prescribedMedications : [prescribedMedications],
        billingStatus,
      });

      if (session) {
        await discharge.save({ session });
      } else {
        await discharge.save();
      }

      admission.status = 'DISCHARGED';
      if (session) {
        await admission.save({ session });
      } else {
        await admission.save();
      }

      const updatedBed = await Bed.findOneAndUpdate(
        { _id: admission.bed },
        { status: 'AVAILABLE', currentAdmission: null },
        { new: true, session }
      );

      const updatedPatient = await Patient.findByIdAndUpdate(
        admission.patient,
        { currentStatus: 'DISCHARGED' },
        { new: true, session }
      );

      await logAudit({
        action: 'DISCHARGE_PATIENT',
        req,
        targetResource: 'Discharge',
        resourceId: discharge._id,
        details: {
          admissionNumber: admission.admissionNumber,
          dischargeCondition,
          billingStatus,
        },
        session,
      });

      return { discharge, admission, bed: updatedBed, patient: updatedPatient };
    });

    return res.status(200).json({
      success: true,
      data: result,
      message: 'Patient discharged successfully. Bed released to AVAILABLE.',
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      data: null,
      message: err.message,
    });
  }
}

export async function getActiveAdmissions(req, res) {
  try {
    const admissions = await Admission.find({ status: 'ACTIVE' })
      .populate('patient')
      .populate('bed')
      .populate('attendingDoctor', 'fullName department role')
      .populate('attendingNurse', 'fullName department role')
      .sort({ admissionDate: -1 });

    return res.status(200).json({
      success: true,
      data: admissions,
      message: `Retrieved ${admissions.length} active admissions`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Error fetching admissions: ' + err.message,
    });
  }
}

export async function getAdmissionHistory(req, res) {
  try {
    const admissions = await Admission.find({ status: 'DISCHARGED' })
      .populate('patient')
      .populate('bed')
      .populate('attendingDoctor', 'fullName department role')
      .sort({ updatedAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      data: admissions,
      message: 'Discharged admissions retrieved',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Error fetching history: ' + err.message,
    });
  }
}
