import express from 'express';
import { getBedGrid, getBedSummary, updateBedStatus } from '../controllers/bedController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/grid', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), getBedGrid);
router.get('/summary', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), getBedSummary);
router.patch('/:id/status', authorizeRoles('ADMIN', 'DOCTOR', 'NURSE'), updateBedStatus);

export default router;
