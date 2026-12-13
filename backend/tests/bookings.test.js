import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTestContext } from './helpers.js';

const futureIso = (daysFromNow) =>
  new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

const pastIso = (daysAgo) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('Bookings & Seat Management API', () => {
  let ctx;
  let adminToken;
  let aliceToken;
  let bobToken;
  let upcomingEvent;
  let pastEvent;

  beforeEach(async () => {
    ctx = createTestContext();

    const admin = await request(ctx.app).post('/api/auth/register').send({
      name: 'Admin',
      email: 'admin@book.com',
      password: 'password123',
      role: 'admin',
    });
    adminToken = admin.body.token;

    const alice = await request(ctx.app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@book.com',
      password: 'password123',
    });
    aliceToken = alice.body.token;

    const bob = await request(ctx.app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@book.com',
      password: 'password123',
    });
    bobToken = bob.body.token;

    const upRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'BOOK-01',
        name: 'Tech Conference',
        venue: 'Jaipur Convention Center',
        category: 'conference',
        date_time: futureIso(7),
        ticket_price: 250,
        seats_available: 10,
      });
    upcomingEvent = upRes.body.event;

    const pastRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'PAST-01',
        name: 'Yesterday Concert',
        venue: 'Old Hall',
        category: 'concert',
        date_time: pastIso(1),
        ticket_price: 300,
        seats_available: 20,
      });
    pastEvent = pastRes.body.event;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('books tickets, stores total_price snapshot & booked_at, and decreases seats_available', async () => {
    const res = await request(ctx.app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      event_id: upcomingEvent.id,
      tickets: 3,
      total_price: 750,
      status: 'confirmed',
    });
    expect(res.body.booking.user_id).toBeTypeOf('number');
    expect(res.body.booking.booked_at).toBeTypeOf('string');
    expect(res.body.seats_available).toBe(7);

    // Even if admin raises ticket_price later, existing booking keeps its original total_price
    await request(ctx.app)
      .put(`/api/events/${upcomingEvent.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticket_price: 999 });

    const myBookings = await request(ctx.app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(myBookings.body.bookings[0].total_price).toBe(750);
  });

  it('rejects invalid ticket counts (0, negative, decimal, non-number, exceeding seats) without changing seats', async () => {
    const invalidPayloads = [
      { tickets: 0 },
      { tickets: -2 },
      { tickets: 1.5 },
      { tickets: 'two' },
      { tickets: 11 }, // only 10 available
    ];

    for (const payload of invalidPayloads) {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send(payload);
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    }

    const row = ctx.db.prepare('SELECT seats_available FROM events WHERE id = ?').get(upcomingEvent.id);
    expect(row.seats_available).toBe(10);
  });

  it('rejects booking an event whose date_time has already passed', async () => {
    const res = await request(ctx.app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/past|started/i);

    const row = ctx.db.prepare('SELECT seats_available FROM events WHERE id = ?').get(pastEvent.id);
    expect(row.seats_available).toBe(20);
  });

  it('allows admin to add seats and blocks non-admin or invalid seat counts', async () => {
    const forbidden = await request(ctx.app)
      .post(`/api/events/${upcomingEvent.id}/add-seats`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ seats: 50 });
    expect(forbidden.status).toBe(403);

    const invalid = await request(ctx.app)
      .post(`/api/events/${upcomingEvent.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 0 });
    expect(invalid.status).toBe(400);

    const added = await request(ctx.app)
      .post(`/api/events/${upcomingEvent.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(added.status).toBe(200);
    expect(added.body.event.seats_available).toBe(60);
  });

  it('returns only the logged-in user bookings in GET /api/bookings/me', async () => {
    await request(ctx.app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });

    await request(ctx.app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ tickets: 1 });

    const aliceBookings = await request(ctx.app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(aliceBookings.status).toBe(200);
    expect(aliceBookings.body.bookings).toHaveLength(1);
    expect(aliceBookings.body.bookings[0].tickets).toBe(2);
    expect(aliceBookings.body.bookings[0].event_name).toBe('Tech Conference');
  });

  it('cancels a booking, restores seats, blocks non-owners (403), blocks double-cancel, and blocks past events', async () => {
    const booked = await request(ctx.app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 4 });
    const bookingId = booked.body.booking.id;

    // Another user cannot cancel Alice's booking
    const otherUserCancel = await request(ctx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(otherUserCancel.status).toBe(403);

    // Alice cancels before event starts
    const cancelled = await request(ctx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.booking.status).toBe('cancelled');
    expect(cancelled.body.seats_available).toBe(10);

    // Second cancel attempt rejected and seats do NOT increase again
    const doubleCancel = await request(ctx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(doubleCancel.status).toBe(400);
    expect(doubleCancel.body.error).toMatch(/already cancelled/i);

    const seatsAfterDouble = ctx.db
      .prepare('SELECT seats_available FROM events WHERE id = ?')
      .get(upcomingEvent.id);
    expect(seatsAfterDouble.seats_available).toBe(10);

    // Booking an event that subsequently starts cannot be cancelled
    const booked2 = await request(ctx.app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });

    ctx.db
      .prepare('UPDATE events SET date_time = ? WHERE id = ?')
      .run(pastIso(1), upcomingEvent.id);

    const lateCancel = await request(ctx.app)
      .post(`/api/bookings/${booked2.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(lateCancel.status).toBe(400);
    expect(lateCancel.body.error).toMatch(/started|past/i);
  });
});