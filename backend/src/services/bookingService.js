import { AppError } from '../middleware/errorHandler.js';

export function createBookingService(bookingRepo, eventRepo) {
  return {
    bookTickets(userId, eventId, tickets) {
      return bookingRepo.runInTransaction(() => {
        const event = eventRepo.findById(eventId);
        if (!event) {
          throw new AppError('Event not found', 404);
        }
        if (new Date(event.date_time) <= new Date()) {
          throw new AppError('Cannot book tickets for a past event', 400);
        }
        if (tickets > event.seats_available) {
          throw new AppError(`Only ${event.seats_available} seats available`, 400);
        }

        const totalPrice = Number((event.ticket_price * tickets).toFixed(2));
        const bookedAt = new Date().toISOString();
        const seatsAvailable = eventRepo.adjustSeats(eventId, -tickets);
        const booking = bookingRepo.create({ userId, eventId, tickets, totalPrice, bookedAt });

        return { booking, seats_available: seatsAvailable };
      });
    },

    addSeats(eventId, seats) {
      return bookingRepo.runInTransaction(() => {
        const event = eventRepo.findById(eventId);
        if (!event) {
          throw new AppError('Event not found', 404);
        }
        eventRepo.adjustSeats(eventId, seats);
        return eventRepo.findById(eventId);
      });
    },

    getUserBookings(userId) {
      return bookingRepo.findByUserId(userId);
    },

    cancelBooking(userId, bookingId) {
      return bookingRepo.runInTransaction(() => {
        const booking = bookingRepo.findById(bookingId);
        if (!booking) {
          throw new AppError('Booking not found', 404);
        }
        if (booking.user_id !== userId) {
          throw new AppError('You can only cancel your own bookings', 403);
        }
        if (booking.status === 'cancelled') {
          throw new AppError('Booking is already cancelled', 400);
        }

        const event = eventRepo.findById(booking.event_id);
        if (!event) {
          throw new AppError('Event not found', 404);
        }
        if (new Date(event.date_time) <= new Date()) {
          throw new AppError('Cannot cancel a booking after the event has started', 400);
        }

        const updatedBooking = bookingRepo.markCancelled(bookingId);
        const seatsAvailable = eventRepo.adjustSeats(booking.event_id, booking.tickets);

        return { booking: updatedBooking, seats_available: seatsAvailable };
      });
    },
  };
}