import { z } from 'zod';

const isoDateString = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Valid ISO date_time is required')
  .transform((val) => new Date(val).toISOString());

export const createEventSchema = z.object({
  event_code: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(1, 'Event name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.string().trim().min(1, 'Category is required'),
  date_time: isoDateString,
  ticket_price: z.coerce.number().min(0, 'Ticket price must be 0 or greater'),
  seats_available: z.coerce.number().int('Seats must be a whole number').min(0, 'Seats must be 0 or greater'),
});

export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided for update'
);