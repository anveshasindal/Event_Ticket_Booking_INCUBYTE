export function createBookingRepository(db) {
  return {
    runInTransaction(fn) {
      return db.transaction(fn)();
    },

    create({ userId, eventId, tickets, totalPrice, bookedAt }) {
      const result = db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, 'confirmed')`
        )
        .run(userId, eventId, tickets, totalPrice, bookedAt);

      return this.findById(result.lastInsertRowid);
    },

    findById(id) {
      return db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    },

    findByUserId(userId) {
      return db
        .prepare(
          `SELECT b.*, e.event_code, e.name AS event_name, e.venue, e.category, e.date_time AS event_date_time
           FROM bookings b
           JOIN events e ON e.id = b.event_id
           WHERE b.user_id = ?
           ORDER BY b.booked_at DESC, b.id DESC`
        )
        .all(userId);
    },

    markCancelled(id) {
      db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(id);
      return this.findById(id);
    },
  };
}