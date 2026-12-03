import { Office, User } from '../models/index.js';

export async function createOffice(req, res) {
  try {
    const { name, type, department, location, description } = req.body;

    if (!name || !type || !department) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Office name, type, and department are required',
      });
    }

    const office = await Office.create({
      name: name.trim(),
      type,
      department: department.trim(),
      location: location?.trim() || '',
      description: description?.trim() || '',
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      data: office,
      message: 'Office created successfully',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: err.message || 'Failed to create office',
    });
  }
}

export async function getOffices(req, res) {
  try {
    const offices = await Office.find({ isActive: true }).sort({ name: 1 });
    return res.status(200).json({
      success: true,
      data: offices,
      message: 'Offices retrieved successfully',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: err.message || 'Failed to retrieve offices',
    });
  }
}

export async function getOfficeStaff(req, res) {
  try {
    const { officeId } = req.params;
    const office = await Office.findById(officeId);

    if (!office || !office.isActive) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Office not found',
      });
    }

    const staff = await User.find({ officeId: office._id, isActive: true }).sort({ fullName: 1 });

    return res.status(200).json({
      success: true,
      data: {
        office,
        staff,
      },
      message: 'Office staff retrieved successfully',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: err.message || 'Failed to retrieve office staff',
    });
  }
}
