import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';

const getJwtSecret = () => process.env.JWT_SECRET || 'dev-jwt-secret-change-in-prod';

export function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    getJwtSecret(),
    { expiresIn: '24h' }
  );
}

export function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token required', 401));
  }

  const token = authHeader.slice(7);
  try {
    req.user = jwt.verify(token, getJwtSecret());
    return next();
  } catch {
    return next(new AppError('Invalid or expired token', 401));
  }
}

export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Admin access required', 403));
  }
  return next();
}