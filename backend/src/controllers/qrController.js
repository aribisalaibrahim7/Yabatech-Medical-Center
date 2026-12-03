import jwt from 'jsonwebtoken';
import { Patient, Admission, MedicalRecord, User } from '../models/index.js';
import { logAudit } from '../utils/auditLogger.js';
import { getJwtSecret } from '../config/jwtConfig.js';

export async function scanQrCode(req, res) {
  try {
    const { qrCodeData } = req.body;

    if (!qrCodeData) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'QR code data hash is required',
      });
    }

    const patient = await Patient.findOne({ qrCodeData });
    if (!patient) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Invalid, deactivated, or expired QR Identity code.',
      });
    }

    // Determine if requester is an authenticated clinical staff member
    let authenticatedStaff = null;
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

    if (token) {
      try {
        const decoded = jwt.verify(token, getJwtSecret());
        const user = await User.findById(decoded.id).select('-passwordHash');
        if (user && user.isActive) {
          authenticatedStaff = user;
        }
      } catch (tokenErr) {
        // Ignored: Treat as unauthenticated emergency scan
      }
    }

    if (!authenticatedStaff) {
      // Unauthenticated public emergency scan: Strictly ZERO PII LEAKAGE
      const zeroPiiSummary = {
        patientId: patient.patientId,
        bloodGroup: patient.bloodGroup,
        genotype: patient.genotype,
        allergies: patient.allergies || [],
        cardStatus: patient.cardStatus,
        currentStatus: patient.currentStatus,
        isAdmitted: patient.currentStatus === 'ADMITTED',
        accessLevel: 'PUBLIC_ZERO_PII',
        verifiedAt: new Date(),
      };

      await logAudit({
        action: 'PUBLIC_QR_EMERGENCY_SCAN',
        req,
        targetResource: 'Patient',
        resourceId: patient._id,
        details: {
          patientId: patient.patientId,
          bloodGroup: patient.bloodGroup,
          accessLevel: 'PUBLIC_ZERO_PII',
        },
      });

      return res.status(200).json({
        success: true,
        data: zeroPiiSummary,
        message: 'Public Emergency Clinical Indicators retrieved with Zero PII Leakage',
      });
    }

    // Authenticated Clinical Staff: Full Inpatient Clinical Overview
    const activeAdmission = await Admission.findOne({
      patient: patient._id,
      status: 'ACTIVE',
    }).populate('bed attendingDoctor');

    const latestRecord = await MedicalRecord.findOne({ patient: patient._id })
      .sort({ visitDate: -1 });

    const fullClinicalSummary = {
      patientId: patient.patientId,
      fullName: patient.fullName,
      dob: patient.dob,
      age: Math.floor((new Date() - new Date(patient.dob)) / (365.25 * 24 * 60 * 60 * 1000)),
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      genotype: patient.genotype,
      allergies: patient.allergies || [],
      existingConditions: patient.existingConditions || [],
      emergencyContact: {
        relationship: patient.emergencyContact?.relationship || 'Family Contact',
        phone: patient.emergencyContact?.phone || 'Not Provided',
      },
      currentStatus: patient.currentStatus,
      cardStatus: patient.cardStatus,
      location: activeAdmission ? {
        ward: activeAdmission.bed?.ward,
        roomNumber: activeAdmission.bed?.roomNumber,
        bedNumber: activeAdmission.bed?.bedNumber,
        attendingDoctor: activeAdmission.attendingDoctor?.fullName,
      } : null,
      recentVitals: latestRecord?.vitalSigns || null,
      activePrescriptions: latestRecord?.prescriptions || [],
      accessLevel: 'STAFF_AUTHENTICATED',
      verifiedBy: authenticatedStaff.fullName,
      verifiedAt: new Date(),
    };

    await logAudit({
      action: 'SCAN_QR_CLINICAL_LOOKUP',
      req: { ...req, user: authenticatedStaff },
      targetResource: 'Patient',
      resourceId: patient._id,
      details: {
        patientId: patient.patientId,
        staffRole: authenticatedStaff.role,
        accessLevel: 'STAFF_AUTHENTICATED',
      },
    });

    return res.status(200).json({
      success: true,
      data: fullClinicalSummary,
      message: 'Full Clinical Overview retrieved securely for authorized staff',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'QR verification error: ' + err.message,
    });
  }
}
