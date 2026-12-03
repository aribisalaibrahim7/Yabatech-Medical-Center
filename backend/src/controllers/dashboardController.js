import { Patient } from '../models/index.js';
import { Bed } from '../models/index.js';
import { Admission } from '../models/index.js';
import { Discharge } from '../models/index.js';
import { Invoice } from '../models/index.js';
import { applyOfficeScope } from '../middleware/auth.js';

export async function getDashboardStats(req, res) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const patientScope = applyOfficeScope(req.user, {});
    const [
      totalPatients,
      admittedPatients,
      totalBeds,
      availableBeds,
      occupiedBeds,
      admittedToday,
      dischargedToday,
      clearedInvoices,
    ] = await Promise.all([
      Patient.countDocuments(patientScope),
      Patient.countDocuments({ ...patientScope, currentStatus: 'ADMITTED' }),
      Bed.countDocuments(),
      Bed.countDocuments({ status: 'AVAILABLE' }),
      Bed.countDocuments({ status: 'OCCUPIED' }),
      Admission.countDocuments({ ...applyOfficeScope(req.user, {}), admissionDate: { $gte: today } }),
      Discharge.countDocuments({ ...applyOfficeScope(req.user, {}), dischargeDate: { $gte: today } }),
      Invoice.find({ status: 'CLEARED' }),
    ]);

    const estimatedRevenue = clearedInvoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);

    return res.status(200).json({
      success: true,
      data: {
        totalPatients,
        admittedPatients,
        totalBeds,
        availableBeds,
        occupiedBeds,
        occupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
        admittedToday,
        dischargedToday,
        estimatedRevenue,
      },
      message: 'Dashboard statistics retrieved',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Dashboard metrics error: ' + err.message,
    });
  }
}

export async function getDashboardCharts(req, res) {
  try {
    const days = 7;
    const timeline = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = d.toLocaleDateString('en-NG', { weekday: 'short', month: 'numeric', day: 'numeric' });

      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0);
      const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);

      const [admissions, discharges] = await Promise.all([
        Admission.countDocuments({ admissionDate: { $gte: start, $lte: end } }),
        Discharge.countDocuments({ dischargeDate: { $gte: start, $lte: end } }),
      ]);

      timeline.push({
        date: dayStr,
        admissions: admissions || 0,
        discharges: discharges || 0,
      });
    }

    const beds = await Bed.find();
    const wardMap = {};
    beds.forEach((bed) => {
      const ward = bed.ward;
      if (!wardMap[ward]) {
        wardMap[ward] = { ward, total: 0, occupied: 0, available: 0 };
      }
      wardMap[ward].total += 1;
      if (bed.status === 'OCCUPIED') wardMap[ward].occupied += 1;
      if (bed.status === 'AVAILABLE') wardMap[ward].available += 1;
    });

    const wardOccupancy = Object.values(wardMap);

    return res.status(200).json({
      success: true,
      data: {
        timeline,
        wardOccupancy,
      },
      message: 'Chart metrics retrieved',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Chart generation error: ' + err.message,
    });
  }
}
