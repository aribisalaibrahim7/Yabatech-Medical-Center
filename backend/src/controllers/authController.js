import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User, Office } from '../models/index.js';
import { userRoles } from '../models/User.js';
import { logAudit } from '../utils/auditLogger.js';
import { getJwtSecret } from '../config/jwtConfig.js';

export async function login(req, res) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Username and password are required',
      });
    }

    const user = await User.findOne({ username, isActive: true });
    if (!user) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Invalid credentials',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Invalid credentials',
      });
    }

    const secret = getJwtSecret();
    const token = jwt.sign(
      { id: user._id, username: user.username, role: user.role },
      secret,
      { expiresIn: '24h' }
    );

    await logAudit({
      action: 'USER_LOGIN',
      req: { ...req, user },
      targetResource: 'User',
      resourceId: user._id,
      details: { role: user.role, username: user.username },
    });

    return res.status(200).json({
      success: true,
      data: {
        token,
        user: user.toJSON(),
      },
      message: 'Login successful',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Login error: ' + err.message,
    });
  }
}

export async function registerStaff(req, res) {
  try {
    const { username, email, password, role, fullName, department, officeId, officeName, officeLocation, title } = req.body;

    if (!username || !email || !password || !role || !fullName || !department) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Username, email, password, role, fullName, and department are required',
      });
    }

    if (!userRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid role supplied',
      });
    }

    const existingUser = await User.findOne({ $or: [{ username }, { email: email.toLowerCase() }] });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        data: null,
        message: 'A user with that username or email already exists',
      });
    }

    let finalOfficeId = officeId || null;
    let finalOfficeName = officeName || '';
    let finalOfficeLocation = officeLocation || '';

    if (finalOfficeId) {
      const office = await Office.findById(finalOfficeId);
      if (!office || !office.isActive) {
        return res.status(404).json({
          success: false,
          data: null,
          message: 'Selected office was not found or is inactive',
        });
      }
      finalOfficeName = office.name;
      finalOfficeLocation = office.location || '';
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username: username.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role,
      fullName: fullName.trim(),
      title: title?.trim() || '',
      department: department.trim(),
      officeId: finalOfficeId,
      officeName: finalOfficeName,
      officeLocation: finalOfficeLocation,
      isActive: true,
    });

    await logAudit({
      action: 'USER_REGISTER',
      req: { ...req, user: req.user },
      targetResource: 'User',
      resourceId: user._id,
      details: { role, username, officeName: finalOfficeName },
    });

    return res.status(201).json({
      success: true,
      data: user.toJSON(),
      message: 'Staff profile created successfully',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Staff registration error: ' + err.message,
    });
  }
}

export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    data: req.user,
    message: 'User profile retrieved',
  });
}

export async function quickPersonaLogin(req, res) {
  try {
    const { role } = req.body;
    if (!role || !userRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Valid role is required',
      });
    }

    const user = await User.findOne({ role, isActive: true });
    if (!user) {
      return res.status(404).json({
        success: false,
        data: null,
        message: `No active user found for role ${role}. Please seed the database.`,
      });
    }

    const secret = getJwtSecret();
    const token = jwt.sign(
      { id: user._id, username: user.username, role: user.role },
      secret,
      { expiresIn: '24h' }
    );

    return res.status(200).json({
      success: true,
      data: {
        token,
        user: user.toJSON(),
      },
      message: `Switched to ${role} persona`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Quick login error: ' + err.message,
    });
  }
}
