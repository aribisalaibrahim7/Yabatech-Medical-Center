import express from 'express';
import {
  admitPatient,
  dischargePatient,
  getActiveAdmissions,
  getAdmissionHistory,
} from '../controllers/admissionController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/admit', authorizeRoles('ADMIN', 'DOCTOR', 'RECEPTIONIST'), admitPatient);
router.post('/discharge', authorizeRoles('ADMIN', 'DOCTOR'), dischargePatient);
router.get('/active', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), getActiveAdmissions);
router.get('/history', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), getAdmissionHistory);

export default router;
