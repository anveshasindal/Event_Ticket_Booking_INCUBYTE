import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

export function createBookingRouter(bookingController) {
  const router = Router();

  router.use(authenticate);

  router.get('/me', bookingController.myBookings);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}