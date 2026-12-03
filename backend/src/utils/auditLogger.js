import { AuditLog } from '../models/index.js';

export async function logAudit({
  action,
  req,
  targetResource,
  resourceId,
  details = {},
  session = null,
}) {
  try {
    const logDoc = new AuditLog({
      action,
      userId: req?.user?._id || null,
      username: req?.user?.username || 'SYSTEM_GUEST',
      role: req?.user?.role || 'ANONYMOUS',
      targetResource,
      resourceId: resourceId ? String(resourceId) : undefined,
      details,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '127.0.0.1',
      timestamp: new Date(),
    });

    if (session) {
      await logDoc.save({ session });
    } else {
      await logDoc.save();
    }
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
}
