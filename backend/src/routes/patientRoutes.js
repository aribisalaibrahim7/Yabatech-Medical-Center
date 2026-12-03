import express from 'express';
import {
  registerPatient,
  getPatients,
  searchPatients,
  getPatientById,
  replacePatientCard,
  getPatientMedicalRecords,
} from '../controllers/patientController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/register', authorizeRoles('ADMIN', 'RECEPTIONIST'), registerPatient);
router.get('/', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), getPatients);
router.get('/search', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), searchPatients);
router.get('/:id', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), getPatientById);
router.post('/:id/replace-card', authorizeRoles('ADMIN', 'RECEPTIONIST'), replacePatientCard);
router.get('/:id/medical-records', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE'), getPatientMedicalRecords);

export default router;
