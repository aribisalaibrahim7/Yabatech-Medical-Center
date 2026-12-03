import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { getJwtSecret } from '../config/jwtConfig.js';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      data: null,
      message: 'Access denied: No authentication token provided',
    });
  }

  const secret = getJwtSecret();

  jwt.verify(token, secret, async (err, decoded) => {
    if (err) {
      return res.status(403).json({
        success: false,
        data: null,
        message: 'Invalid or expired authentication token',
      });
    }

    try {
      const user = await User.findById(decoded.id).select('-passwordHash');
      if (!user || !user.isActive) {
        return res.status(403).json({
          success: false,
          data: null,
          message: 'User account is inactive or no longer exists',
        });
      }

      req.user = user;
      next();
    } catch (fetchErr) {
      return res.status(500).json({
        success: false,
        data: null,
        message: 'Authentication verification error',
      });
    }
  });
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Unauthorized: User not authenticated',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        data: null,
        message: `Forbidden: Role '${req.user.role}' lacks permission for this action. Required: ${allowedRoles.join(', ')}`,
      });
    }

    next();
  };
}

export function applyOfficeScope(user, filter = {}) {
  if (!user || user.role === 'ADMIN' || !user.officeId) {
    return filter;
  }

  return {
    ...filter,
    officeId: user.officeId,
  };
}
