import { LabTest } from '../models/index.js';
import { generateLabRequestNumber } from '../utils/idGenerator.js';
import { logAudit } from '../utils/auditLogger.js';

export async function getLabTests(req, res) {
  try {
    const { status, priority, patient } = req.query;
    const filter = {};

    if (status && status !== 'ALL') filter.status = status;
    if (priority && priority !== 'ALL') filter.priority = priority;
    if (patient) filter.patient = patient;

    const tests = await LabTest.find(filter)
      .populate('patient', 'fullName patientId bloodGroup')
      .populate('requestedBy', 'fullName role department')
      .populate('processedBy', 'fullName role department')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: tests,
      message: `Retrieved ${tests.length} lab test records`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to retrieve lab tests: ' + err.message,
    });
  }
}

export async function createLabRequest(req, res) {
  try {
    const { patientId, testType, priority = 'ROUTINE', clinicalNotes = '' } = req.body;

    if (!patientId || !testType) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Missing required fields: patientId, testType',
      });
    }

    const labRequestNumber = await generateLabRequestNumber();

    const labTest = new LabTest({
      labRequestNumber,
      patient: patientId,
      requestedBy: req.user._id,
      testType: testType.trim(),
      priority,
      clinicalNotes,
      status: 'PENDING',
    });

    await labTest.save();

    const populated = await LabTest.findById(labTest._id)
      .populate('patient', 'fullName patientId bloodGroup')
      .populate('requestedBy', 'fullName role department');

    await logAudit({
      action: 'CREATE_LAB_REQUEST',
      req,
      targetResource: 'LabTest',
      resourceId: labTest._id,
      details: { labRequestNumber, testType, priority, patientId },
    });

    return res.status(201).json({
      success: true,
      data: populated || labTest,
      message: `Lab test request ${labRequestNumber} created successfully`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to create lab test: ' + err.message,
    });
  }
}

export async function updateLabResult(req, res) {
  try {
    const { id } = req.params;
    const { resultSummary, resultNotes, status = 'COMPLETED' } = req.body;

    if (!resultSummary) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Result summary is required to report lab findings',
      });
    }

    if (!['PROCESSING', 'COMPLETED'].includes(status)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid status transition. Allowed: PROCESSING, COMPLETED',
      });
    }

    const labTest = await LabTest.findById(id);
    if (!labTest) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Lab test not found',
      });
    }

    if (labTest.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Cannot update a cancelled lab test',
      });
    }

    labTest.resultSummary = resultSummary;
    labTest.resultNotes = resultNotes || '';
    labTest.status = status;
    labTest.processedBy = req.user._id;
    if (status === 'COMPLETED') {
      labTest.reportedAt = new Date();
    }
    if (!labTest.sampleCollectedAt) {
      labTest.sampleCollectedAt = new Date();
    }

    await labTest.save();

    const populated = await LabTest.findById(labTest._id)
      .populate('patient', 'fullName patientId bloodGroup')
      .populate('requestedBy', 'fullName role department')
      .populate('processedBy', 'fullName role department');

    await logAudit({
      action: 'UPDATE_LAB_RESULT',
      req,
      targetResource: 'LabTest',
      resourceId: labTest._id,
      details: { labRequestNumber: labTest.labRequestNumber, status, processedBy: req.user._id },
    });

    return res.status(200).json({
      success: true,
      data: populated || labTest,
      message: `Lab result recorded. Status: ${status}`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to update lab result: ' + err.message,
    });
  }
}

export async function cancelLabTest(req, res) {
  try {
    const { id } = req.params;

    const labTest = await LabTest.findById(id);
    if (!labTest) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Lab test not found',
      });
    }

    if (labTest.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Cannot cancel an already completed lab test',
      });
    }

    labTest.status = 'CANCELLED';
    await labTest.save();

    await logAudit({
      action: 'CANCEL_LAB_TEST',
      req,
      targetResource: 'LabTest',
      resourceId: labTest._id,
      details: { labRequestNumber: labTest.labRequestNumber },
    });

    return res.status(200).json({
      success: true,
      data: labTest,
      message: `Lab test ${labTest.labRequestNumber} cancelled`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to cancel lab test: ' + err.message,
    });
  }
}
