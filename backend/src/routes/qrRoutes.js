import express from 'express';
import { scanQrCode } from '../controllers/qrController.js';

const router = express.Router();

router.post('/scan', scanQrCode);

export default router;
