import express from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { createOffice, getOffices, getOfficeStaff } from '../controllers/officeController.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'LAB_STAFF', 'ACCOUNTANT'), getOffices);
router.get('/:officeId/staff', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'LAB_STAFF', 'ACCOUNTANT'), getOfficeStaff);
router.post('/', authorizeRoles('ADMIN'), createOffice);

export default router;
