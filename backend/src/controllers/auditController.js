import { AuditLog } from '../models/index.js';

export async function getAuditLogs(req, res) {
  try {
    const { action, limit = 50 } = req.query;
    const filter = {};
    if (action) {
      filter.action = action;
    }

    const logs = await AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(Number(limit));

    return res.status(200).json({
      success: true,
      data: logs,
      message: `Retrieved ${logs.length} audit trail logs`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Audit retrieval error: ' + err.message,
    });
  }
}
