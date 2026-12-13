# Event Ticket Booking System

- This app is for booking tickets of different events online.
- Two type of users will be there: normal user and admin.
- User can register, login, see all upcoming events and search or filter by name, venue, category, date and price.
- User can book tickets for event, see all their bookings in My Bookings page, and cancel booking before event start.
- Admin can add new event, update event details, delete event and add more seats to existing event.
- Main rules to handle: event code must be unique, ticket count must be whole number minimum 1 and not more than available seats, past events cannot be booked.
- On cancel, seats should be added back and same booking cannot be cancelled two times.
- Tech stack: Node.js, TypeScript, Express, SQLite for backend and React, Vite, Tailwind CSS for frontend.