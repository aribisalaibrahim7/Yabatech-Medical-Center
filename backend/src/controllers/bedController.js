import { Bed } from '../models/index.js';

export async function getBedGrid(req, res) {
  try {
    const beds = await Bed.find()
      .populate({
        path: 'currentAdmission',
        populate: [
          { path: 'patient', select: 'fullName patientId gender bloodGroup' },
          { path: 'attendingDoctor', select: 'fullName department' },
        ],
      })
      .sort({ ward: 1, roomNumber: 1, bedNumber: 1 });

    const grouped = beds.reduce((acc, bed) => {
      const ward = bed.ward || 'General';
      if (!acc[ward]) {
        acc[ward] = [];
      }
      acc[ward].push(bed);
      return acc;
    }, {});

    return res.status(200).json({
      success: true,
      data: {
        total: beds.length,
        grouped,
        beds,
      },
      message: 'Bed grid retrieved',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to fetch bed grid: ' + err.message,
    });
  }
}

export async function getBedSummary(req, res) {
  try {
    const summary = await Bed.aggregate([
      {
        $group: {
          _id: { ward: '$ward', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]);

    const formatted = {};
    summary.forEach((item) => {
      const ward = item._id.ward;
      const status = item._id.status;
      if (!formatted[ward]) {
        formatted[ward] = { AVAILABLE: 0, OCCUPIED: 0, RESERVED: 0, MAINTENANCE: 0, TOTAL: 0 };
      }
      formatted[ward][status] = item.count;
      formatted[ward].TOTAL += item.count;
    });

    return res.status(200).json({
      success: true,
      data: formatted,
      message: 'Bed occupancy summary retrieved',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Failed to fetch bed summary: ' + err.message,
    });
  }
}

export async function updateBedStatus(req, res) {
  try {
    const { status } = req.body;
    const { id } = req.params;

    const bed = await Bed.findById(id);
    if (!bed) {
      return res.status(404).json({ success: false, message: 'Bed not found' });
    }

    if (bed.status === 'OCCUPIED' && status !== 'OCCUPIED') {
      return res.status(400).json({
        success: false,
        message: 'Cannot manually change status of an occupied bed. Discharge patient first.',
      });
    }

    bed.status = status;
    await bed.save();

    return res.status(200).json({
      success: true,
      data: bed,
      message: `Bed status updated to ${status}`,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
