import { parsePositiveIntId } from '../utils/parseId.js';
import { createEventSchema, updateEventSchema } from '../validators/eventValidator.js';

export function createEventController(eventService) {
  return {
    create(req, res, next) {
      try {
        const data = createEventSchema.parse(req.body);
        const event = eventService.createEvent(data);
        res.status(201).json({ event });
      } catch (err) {
        next(err);
      }
    },

    list(req, res, next) {
      try {
        const includePast = req.query.includePast === 'true';
        const events = eventService.listUpcomingEvents(includePast);
        res.status(200).json({ events });
      } catch (err) {
        next(err);
      }
    },

    search(req, res, next) {
      try {
        const events = eventService.searchEvents(req.query);
        res.status(200).json({ events });
      } catch (err) {
        next(err);
      }
    },

    update(req, res, next) {
      try {
        const id = parsePositiveIntId(req.params.id, 'event');
        const data = updateEventSchema.parse(req.body);
        const event = eventService.updateEvent(id, data);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },

    remove(req, res, next) {
      try {
        const id = parsePositiveIntId(req.params.id, 'event');
        eventService.deleteEvent(id);
        res.status(200).json({ message: 'Event deleted successfully' });
      } catch (err) {
        next(err);
      }
    },
  };
}