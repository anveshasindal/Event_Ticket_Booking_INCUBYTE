import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

export function createAuthRouter(authController) {
  const router = Router();

  router.post('/register', authController.register);
  router.post('/login', authController.login);
  router.get('/me', authenticate, authController.me);

  return router;
}