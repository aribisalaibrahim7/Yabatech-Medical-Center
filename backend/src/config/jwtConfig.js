import crypto from 'crypto';

let devSecret = null;

export function getJwtSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL SECURITY ERROR: JWT_SECRET environment variable must be set in production!');
  }

  if (!devSecret) {
    devSecret = crypto.randomBytes(32).toString('hex');
    console.warn('⚠️ WARNING: No JWT_SECRET specified in environment. Generated ephemeral cryptographic development secret.');
  }

  return devSecret;
}
