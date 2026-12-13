import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z.number().int('Tickets must be a whole number').min(1, 'Tickets must be at least 1'),
});

export const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number').min(1, 'Seats to add must be at least 1'),
});