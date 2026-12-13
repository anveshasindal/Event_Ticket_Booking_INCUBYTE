import { AppError } from '../middleware/errorHandler.js';
import { bookTicketsSchema, addSeatsSchema } from '../validators/bookingValidator.js';

function parseId(rawId, label) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label} ID`, 400);
  }
  return id;
}

export function createBookingController(bookingService) {
  return {
    book(req, res, next) {
      try {
        const eventId = parseId(req.params.id, 'event');
        const { tickets } = bookTicketsSchema.parse(req.body);
        const result = bookingService.bookTickets(req.user.id, eventId, tickets);
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    },

    addSeats(req, res, next) {
      try {
        const eventId = parseId(req.params.id, 'event');
        const { seats } = addSeatsSchema.parse(req.body);
        const event = bookingService.addSeats(eventId, seats);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },

    myBookings(req, res, next) {
      try {
        const bookings = bookingService.getUserBookings(req.user.id);
        res.status(200).json({ bookings });
      } catch (err) {
        next(err);
      }
    },

    cancel(req, res, next) {
      try {
        const bookingId = parseId(req.params.id, 'booking');
        const result = bookingService.cancelBooking(req.user.id, bookingId);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },
  };
}