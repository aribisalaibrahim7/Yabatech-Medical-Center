import { Patient } from '../models/index.js';
import { MedicalRecord } from '../models/index.js';
import { Admission } from '../models/index.js';
import { generatePatientId, generateQrCodeData } from '../utils/idGenerator.js';
import { logAudit } from '../utils/auditLogger.js';
import { applyOfficeScope } from '../middleware/auth.js';

export async function registerPatient(req, res) {
  try {
    const {
      fullName,
      dob,
      gender,
      phone,
      email,
      address,
      emergencyContact,
      bloodGroup,
      genotype,
      allergies,
      existingConditions,
      photoUrl,
    } = req.body;

    if (!fullName || !dob || !gender || !phone || !bloodGroup || !genotype) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Missing required registration fields (fullName, dob, gender, phone, bloodGroup, genotype)',
      });
    }

    const patientId = await generatePatientId();
    const qrCodeData = generateQrCodeData(patientId);

    const patient = new Patient({
      patientId,
      fullName,
      photoUrl: photoUrl || '',
      dob: new Date(dob),
      gender,
      phone,
      email: email || '',
      address: address || '',
      emergencyContact: emergencyContact || { name: '', relationship: '', phone: '' },
      bloodGroup,
      genotype,
      allergies: Array.isArray(allergies) ? allergies : (allergies ? [allergies] : []),
      existingConditions: Array.isArray(existingConditions) ? existingConditions : (existingConditions ? [existingConditions] : []),
      currentStatus: 'OUTPATIENT',
      cardStatus: 'ACTIVE',
      officeId: req.user?.officeId || null,
      officeName: req.user?.officeName || '',
      officeLocation: req.user?.officeLocation || '',
      qrCodeData,
    });

    await patient.save();

    await logAudit({
      action: 'REGISTER_PATIENT',
      req,
      targetResource: 'Patient',
      resourceId: patient._id,
      details: { patientId, fullName, bloodGroup, genotype },
    });

    return res.status(201).json({
      success: true,
      data: patient,
      message: `Patient registered successfully with ID: ${patientId}`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to register patient: ' + err.message,
    });
  }
}

export async function getPatients(req, res) {
  try {
    const { query, status, page = 1, limit = 50 } = req.query;
    const filter = applyOfficeScope(req.user, {});

    if (status) {
      filter.currentStatus = status;
    }

    if (query) {
      filter.$or = [
        { fullName: { $regex: query, $options: 'i' } },
        { patientId: { $regex: query, $options: 'i' } },
        { phone: { $regex: query, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [patients, total] = await Promise.all([
      Patient.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Patient.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        patients,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      },
      message: 'Patients retrieved',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Error fetching patients: ' + err.message,
    });
  }
}

export async function searchPatients(req, res) {
  try {
    const { query } = req.query;
    if (!query) {
      return res.status(200).json({ success: true, data: [], message: 'No search term' });
    }

    const baseFilter = applyOfficeScope(req.user, {});
    const patients = await Patient.find({
      ...baseFilter,
      $or: [
        { fullName: { $regex: query, $options: 'i' } },
        { patientId: { $regex: query, $options: 'i' } },
        { phone: { $regex: query, $options: 'i' } },
      ],
    }).limit(15);

    return res.status(200).json({
      success: true,
      data: patients,
      message: `Found ${patients.length} matching patients`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Search error: ' + err.message,
    });
  }
}

export async function getPatientById(req, res) {
  try {
    const patientQuery = applyOfficeScope(req.user, {});
    const patient = await Patient.findOne({
      _id: req.params.id,
      ...patientQuery,
    });
    if (!patient) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Patient not found',
      });
    }

    const activeAdmission = await Admission.findOne({
      patient: patient._id,
      status: 'ACTIVE',
    }).populate('bed attendingDoctor attendingNurse');

    await logAudit({
      action: 'VIEW_PATIENT',
      req,
      targetResource: 'Patient',
      resourceId: patient._id,
      details: { patientId: patient.patientId },
    });

    return res.status(200).json({
      success: true,
      data: {
        patient,
        activeAdmission,
      },
      message: 'Patient retrieved',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Error fetching patient: ' + err.message,
    });
  }
}

export async function replacePatientCard(req, res) {
  try {
    const patient = await Patient.findOne({
      _id: req.params.id,
      ...applyOfficeScope(req.user, {}),
    });
    if (!patient) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Patient not found',
      });
    }

    const oldQr = patient.qrCodeData;
    const newQr = generateQrCodeData(patient.patientId);

    patient.cardStatus = 'REPLACED';
    await patient.save();

    patient.qrCodeData = newQr;
    patient.cardStatus = 'ACTIVE';
    await patient.save();

    await logAudit({
      action: 'REPLACE_ID_CARD',
      req,
      targetResource: 'Patient',
      resourceId: patient._id,
      details: {
        patientId: patient.patientId,
        oldQrHash: oldQr.substring(0, 10) + '...',
        newQrHash: newQr.substring(0, 10) + '...',
        reason: req.body.reason || 'Card Replaced by Staff',
      },
    });

    return res.status(200).json({
      success: true,
      data: patient,
      message: 'Patient ID card has been reissued with a fresh secure QR code hash',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to replace ID card: ' + err.message,
    });
  }
}

export async function getPatientMedicalRecords(req, res) {
  try {
    const records = await MedicalRecord.find({ patient: req.params.id })
      .populate('doctor', 'fullName department role')
      .sort({ visitDate: -1 });

    await logAudit({
      action: 'VIEW_MEDICAL_RECORDS',
      req,
      targetResource: 'MedicalRecord',
      resourceId: req.params.id,
      details: { count: records.length },
    });

    return res.status(200).json({
      success: true,
      data: records,
      message: 'Medical records retrieved',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Error fetching medical records: ' + err.message,
    });
  }
}
