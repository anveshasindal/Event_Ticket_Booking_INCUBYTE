import { AppError } from '../middleware/errorHandler.js';

export function parsePositiveIntId(rawId, label = 'resource') {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label} ID`, 400);
  }
  return id;
}