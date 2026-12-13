export function createEventRepository(db) {
  return {
    create(event) {
      const result = db
        .prepare(
          `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          event.event_code,
          event.name,
          event.venue,
          event.category,
          event.date_time,
          event.ticket_price,
          event.seats_available
        );

      return this.findById(result.lastInsertRowid);
    },

    findById(id) {
      return db.prepare('SELECT * FROM events WHERE id = ?').get(id);
    },

    findByCode(eventCode) {
      return db.prepare('SELECT * FROM events WHERE event_code = ?').get(eventCode);
    },

    findUpcoming(nowIso) {
      return db
        .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
        .all(nowIso);
    },

    findAll() {
      return db.prepare('SELECT * FROM events ORDER BY date_time ASC').all();
    },

    search({ name, venue, category, startDate, endDate, minPrice, maxPrice }) {
      const conditions = [];
      const params = [];

      if (name) {
        conditions.push('LOWER(name) LIKE ?');
        params.push(`%${name.toLowerCase()}%`);
      }
      if (venue) {
        conditions.push('LOWER(venue) LIKE ?');
        params.push(`%${venue.toLowerCase()}%`);
      }
      if (category) {
        conditions.push('LOWER(category) = LOWER(?)');
        params.push(category);
      }
      if (startDate) {
        const startIso = startDate.length === 10 ? `${startDate}T00:00:00.000Z` : new Date(startDate).toISOString();
        conditions.push('date_time >= ?');
        params.push(startIso);
      }
      if (endDate) {
        const endIso = endDate.length === 10 ? `${endDate}T23:59:59.999Z` : new Date(endDate).toISOString();
        conditions.push('date_time <= ?');
        params.push(endIso);
      }
      if (minPrice !== undefined && minPrice !== '') {
        conditions.push('ticket_price >= ?');
        params.push(Number(minPrice));
      }
      if (maxPrice !== undefined && maxPrice !== '') {
        conditions.push('ticket_price <= ?');
        params.push(Number(maxPrice));
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      return db.prepare(`SELECT * FROM events ${whereClause} ORDER BY date_time ASC`).all(...params);
    },

    update(id, fields) {
      db.prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?, ticket_price = ?, seats_available = ?
         WHERE id = ?`
      ).run(
        fields.event_code,
        fields.name,
        fields.venue,
        fields.category,
        fields.date_time,
        fields.ticket_price,
        fields.seats_available,
        id
      );

      return this.findById(id);
    },

    delete(id) {
      return db.prepare('DELETE FROM events WHERE id = ?').run(id);
    },
    adjustSeats(id, delta) {
      db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(delta, id);
      return this.findById(id).seats_available;
    },
  };
}