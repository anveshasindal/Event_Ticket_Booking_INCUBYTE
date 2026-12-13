import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler.js';
import { createUserRepository } from './repositories/userRepository.js';
import { createAuthService } from './services/authService.js';
import { createAuthController } from './controllers/authController.js';
import { createAuthRouter } from './routes/authRoutes.js';

export function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.status(200).json({ status: 'ok', database: 'connected' });
  });

  const userRepo = createUserRepository(db);
  const authService = createAuthService(userRepo);
  const authController = createAuthController(authService);
  app.use('/api/auth', createAuthRouter(authController));

  app.use(errorHandler);

  return app;
}