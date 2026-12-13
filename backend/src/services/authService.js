import bcrypt from 'bcryptjs';
import { AppError } from '../middleware/errorHandler.js';
import { signToken } from '../middleware/auth.js';

export function createAuthService(userRepo) {
  return {
    async register({ name, email, password, role }) {
      const existing = userRepo.findByEmail(email);
      if (existing) {
        throw new AppError('User with this email already exists', 409);
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = userRepo.create({ name, email, passwordHash, role });
      const token = signToken(user);

      return { user, token };
    },

    async login({ email, password }) {
      const record = userRepo.findByEmail(email);
      if (!record) {
        throw new AppError('Invalid email or password', 401);
      }

      const isValid = await bcrypt.compare(password, record.password_hash);
      if (!isValid) {
        throw new AppError('Invalid email or password', 401);
      }

      const user = {
        id: record.id,
        name: record.name,
        email: record.email,
        role: record.role,
        created_at: record.created_at,
      };
      const token = signToken(user);

      return { user, token };
    },
  };
}