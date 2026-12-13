import { AppError } from '../middleware/errorHandler.js';

export function createEventService(eventRepo) {
  return {
    createEvent(data) {
      const existing = eventRepo.findByCode(data.event_code);
      if (existing) {
        throw new AppError(`Event code '${data.event_code}' already exists`, 409);
      }
      return eventRepo.create(data);
    },

    listUpcomingEvents(includePast = false) {
      if (includePast) {
        return eventRepo.findAll();
      }
      return eventRepo.findUpcoming(new Date().toISOString());
    },

    searchEvents(filters) {
      return eventRepo.search(filters);
    },

    updateEvent(id, data) {
      const existing = eventRepo.findById(id);
      if (!existing) {
        throw new AppError('Event not found', 404);
      }

      if (data.event_code) {
        const conflict = eventRepo.findByCode(data.event_code);
        if (conflict && conflict.id !== existing.id) {
          throw new AppError(`Event code '${data.event_code}' already exists`, 409);
        }
      }

      const merged = {
        event_code: data.event_code ?? existing.event_code,
        name: data.name ?? existing.name,
        venue: data.venue ?? existing.venue,
        category: data.category ?? existing.category,
        date_time: data.date_time ?? existing.date_time,
        ticket_price: data.ticket_price ?? existing.ticket_price,
        seats_available: data.seats_available ?? existing.seats_available,
      };

      return eventRepo.update(id, merged);
    },

    deleteEvent(id) {
      const existing = eventRepo.findById(id);
      if (!existing) {
        throw new AppError('Event not found', 404);
      }
      eventRepo.delete(id);
    },
  };
}