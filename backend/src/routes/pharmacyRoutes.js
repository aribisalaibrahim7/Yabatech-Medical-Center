import express from 'express';
import {
  getPrescriptions,
  createPrescription,
  updatePrescriptionStatus,
} from '../controllers/pharmacyController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/prescriptions', authorizeRoles('ADMIN', 'DOCTOR', 'PHARMACIST', 'NURSE'), getPrescriptions);
router.post('/prescriptions', authorizeRoles('ADMIN', 'DOCTOR'), createPrescription);
router.patch('/prescriptions/:id/status', authorizeRoles('ADMIN', 'PHARMACIST'), updatePrescriptionStatus);

export default router;
