import express from 'express';
import { getDashboardStats, getDashboardCharts } from '../controllers/dashboardController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/stats', getDashboardStats);
router.get('/charts', getDashboardCharts);

export default router;
