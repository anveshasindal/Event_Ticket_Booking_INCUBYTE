import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler.js';
import { createUserRepository } from './repositories/userRepository.js';
import { createAuthService } from './services/authService.js';
import { createAuthController } from './controllers/authController.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createEventRepository } from './repositories/eventRepository.js';
import { createEventService } from './services/eventService.js';
import { createEventController } from './controllers/eventController.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { createBookingRepository } from './repositories/bookingRepository.js';
import { createBookingService } from './services/bookingService.js';
import { createBookingController } from './controllers/bookingController.js';
import { createBookingRouter } from './routes/bookingRoutes.js';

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

  const eventRepo = createEventRepository(db);
  const bookingRepo = createBookingRepository(db);

  const eventService = createEventService(eventRepo);
  const eventController = createEventController(eventService);

  const bookingService = createBookingService(bookingRepo, eventRepo);
  const bookingController = createBookingController(bookingService);

  app.use('/api/events', createEventRouter(eventController, bookingController));
  app.use('/api/bookings', createBookingRouter(bookingController));

  app.use(errorHandler);

  return app;
}