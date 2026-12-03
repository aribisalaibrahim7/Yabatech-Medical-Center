import { Invoice, Patient } from '../models/index.js';
import { logAudit } from '../utils/auditLogger.js';

export async function getInvoices(req, res) {
  try {
    const { status, patientId } = req.query;
    const filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (patientId) filter.patient = patientId;

    const invoices = await Invoice.find(filter)
      .populate('patient')
      .populate('settledBy', 'fullName department')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: invoices,
      message: `Retrieved ${invoices.length} invoices`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to fetch invoices: ' + err.message,
    });
  }
}

export async function createInvoice(req, res) {
  try {
    const { patientId, admissionId, encounterCategory, amount, notes } = req.body;

    if (!patientId || !encounterCategory || amount === undefined) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Missing required invoice parameters (patientId, encounterCategory, amount)',
      });
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Patient not found',
      });
    }

    const count = await Invoice.countDocuments();
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

    const invoice = await Invoice.create({
      invoiceNumber,
      patient: patient._id,
      admission: admissionId || null,
      encounterCategory,
      amount: Number(amount),
      status: 'PENDING',
      notes,
    });

    await logAudit({
      action: 'CREATE_INVOICE',
      req,
      targetResource: 'Invoice',
      resourceId: invoice._id,
      details: {
        invoiceNumber,
        patientId: patient.patientId,
        amount: Number(amount),
      },
    });

    return res.status(201).json({
      success: true,
      data: invoice,
      message: `Invoice ${invoiceNumber} generated successfully`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to create invoice: ' + err.message,
    });
  }
}

export async function settleInvoice(req, res) {
  try {
    const { id } = req.params;
    const { paymentMethod = 'CARD', status } = req.body;

    const invoice = await Invoice.findById(id);
    if (!invoice) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Invoice record not found',
      });
    }

    const previousStatus = invoice.status;
    const newStatus = status || (previousStatus === 'PENDING' ? 'CLEARED' : 'PENDING');
    invoice.status = newStatus;

    if (newStatus === 'CLEARED') {
      invoice.paymentMethod = paymentMethod;
      invoice.paidAt = new Date();
      invoice.settledBy = req.user._id;
    } else if (newStatus === 'PENDING') {
      invoice.paymentMethod = null;
      invoice.paidAt = null;
      invoice.settledBy = null;
    }

    await invoice.save();

    await logAudit({
      action: 'SETTLE_INVOICE',
      req,
      targetResource: 'Invoice',
      resourceId: invoice._id,
      details: {
        invoiceNumber: invoice.invoiceNumber,
        previousStatus,
        newStatus,
        paymentMethod: invoice.paymentMethod,
        amount: invoice.amount,
      },
    });

    return res.status(200).json({
      success: true,
      data: invoice,
      message: `Invoice status updated to ${newStatus}`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to settle invoice: ' + err.message,
    });
  }
}

export async function getBillingSummary(req, res) {
  try {
    const invoices = await Invoice.find();
    const totalInvoices = invoices.length;
    const cleared = invoices.filter(i => i.status === 'CLEARED');
    const pending = invoices.filter(i => i.status === 'PENDING');

    const totalRevenue = cleared.reduce((sum, i) => sum + (i.amount || 0), 0);
    const pendingRevenue = pending.reduce((sum, i) => sum + (i.amount || 0), 0);

    return res.status(200).json({
      success: true,
      data: {
        totalInvoices,
        clearedCount: cleared.length,
        pendingCount: pending.length,
        totalRevenue,
        pendingRevenue,
      },
      message: 'Billing summary retrieved',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to generate billing summary: ' + err.message,
    });
  }
}
