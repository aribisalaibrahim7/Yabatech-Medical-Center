import express from 'express';
import {
  getInvoices,
  createInvoice,
  settleInvoice,
  getBillingSummary,
} from '../controllers/billingController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/invoices', authorizeRoles('ADMIN', 'ACCOUNTANT'), getInvoices);
router.get('/summary', authorizeRoles('ADMIN', 'ACCOUNTANT'), getBillingSummary);
router.post('/invoices', authorizeRoles('ADMIN', 'ACCOUNTANT'), createInvoice);
router.patch('/invoices/:id/settle', authorizeRoles('ADMIN', 'ACCOUNTANT'), settleInvoice);

export default router;
