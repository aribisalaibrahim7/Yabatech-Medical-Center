import express from 'express';
import { createMedicalRecord } from '../controllers/medicalRecordController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/', authorizeRoles('ADMIN', 'DOCTOR'), createMedicalRecord);

export default router;
