import express from 'express';
import { login, getMe, quickPersonaLogin, registerStaff } from '../controllers/authController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', login);
router.post('/register', authenticateToken, authorizeRoles('ADMIN'), registerStaff);
router.post('/quick-switch', quickPersonaLogin);
router.get('/me', authenticateToken, getMe);

export default router;
