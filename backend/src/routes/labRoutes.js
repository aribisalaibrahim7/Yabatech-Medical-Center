import express from 'express';
import {
  getLabTests,
  createLabRequest,
  updateLabResult,
  cancelLabTest,
} from '../controllers/labController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

// View lab tests — all clinical staff
router.get('/tests', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE', 'LAB_STAFF'), getLabTests);

// Create lab test request — doctors and admins
router.post('/tests', authorizeRoles('ADMIN', 'DOCTOR'), createLabRequest);

// Enter lab results — lab staff and admin
router.patch('/tests/:id/result', authorizeRoles('ADMIN', 'LAB_STAFF'), updateLabResult);

// Cancel lab test — doctors and admin only
router.patch('/tests/:id/cancel', authorizeRoles('ADMIN', 'DOCTOR'), cancelLabTest);

export default router;
