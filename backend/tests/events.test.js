import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTestContext } from './helpers.js';

const futureIso = (daysFromNow) =>
  new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

const pastIso = (daysAgo) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('Events API', () => {
  let ctx;
  let adminToken;
  let userToken;

  beforeEach(async () => {
    ctx = createTestContext();

    const adminRes = await request(ctx.app).post('/api/auth/register').send({
      name: 'Admin',
      email: 'admin@events.com',
      password: 'password123',
      role: 'admin',
    });
    adminToken = adminRes.body.token;

    const userRes = await request(ctx.app).post('/api/auth/register').send({
      name: 'User',
      email: 'user@events.com',
      password: 'password123',
      role: 'user',
    });
    userToken = userRes.body.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  const sampleEvent = (overrides = {}) => ({
    event_code: 'EVT-101',
    name: 'Indie Rock Night',
    venue: 'Jaipur Arena',
    category: 'concert',
    date_time: futureIso(10),
    ticket_price: 500,
    seats_available: 100,
    ...overrides,
  });

  it('rejects unauthenticated requests to /api/events with 401', async () => {
    const res = await request(ctx.app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('allows admin to create an event and rejects non-admin with 403', async () => {
    const forbidden = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(sampleEvent());
    expect(forbidden.status).toBe(403);

    const created = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());

    expect(created.status).toBe(201);
    expect(created.body.event).toMatchObject({
      event_code: 'EVT-101',
      name: 'Indie Rock Night',
      venue: 'Jaipur Arena',
      category: 'concert',
      ticket_price: 500,
      seats_available: 100,
    });
    expect(created.body.event.id).toBeTypeOf('number');
  });

  it('rejects duplicate event_code on create with 409 Conflict', async () => {
    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ event_code: 'UNIQUE-01' }));

    const dup = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ event_code: 'UNIQUE-01', name: 'Another Show' }));

    expect(dup.status).toBe(409);
    expect(dup.body.error).toMatch(/event_code|event code|already exists/i);
  });

  it('lists only upcoming events sorted by date_time ascending', async () => {
    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ event_code: 'PAST-01', name: 'Old Concert', date_time: pastIso(2) }));

    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ event_code: 'FUT-02', name: 'Later Conf', date_time: futureIso(15) }));

    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ event_code: 'FUT-01', name: 'Sooner Show', date_time: futureIso(3) }));

    const res = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(2);
    expect(res.body.events.map((e) => e.event_code)).toEqual(['FUT-01', 'FUT-02']);
  });

  it('updates an event (admin only) and blocks updating to a duplicate event_code', async () => {
    const first = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ event_code: 'EVT-A' }));

    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ event_code: 'EVT-B' }));

    const id = first.body.event.id;

    // Non-admin blocked
    const forbidden = await request(ctx.app)
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });
    expect(forbidden.status).toBe(403);

    // Updating to another event's code rejected with 409
    const dupRes = await request(ctx.app)
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'EVT-B' });
    expect(dupRes.status).toBe(409);

    // Updating with same code + new price/name succeeds
    const updated = await request(ctx.app)
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'EVT-A', name: 'Updated Rock Night', ticket_price: 750 });
    expect(updated.status).toBe(200);
    expect(updated.body.event.name).toBe('Updated Rock Night');
    expect(updated.body.event.ticket_price).toBe(750);
  });

  it('deletes an event (admin only) and returns 404 for unknown event', async () => {
    const created = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent({ event_code: 'DEL-01' }));
    const id = created.body.event.id;

    const forbidden = await request(ctx.app)
      .delete(`/api/events/${id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(forbidden.status).toBe(403);

    const deleted = await request(ctx.app)
      .delete(`/api/events/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(200);

    const notFound = await request(ctx.app)
      .delete(`/api/events/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(notFound.status).toBe(404);
  });

  it('searches and filters events by name, venue, category, date range, and price range', async () => {
    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        sampleEvent({
          event_code: 'SRCH-1',
          name: 'JS Tech Summit',
          venue: 'Bangalore Hub',
          category: 'conference',
          date_time: futureIso(5),
          ticket_price: 1200,
        })
      );

    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(
        sampleEvent({
          event_code: 'SRCH-2',
          name: 'Classical Symphony',
          venue: 'Jaipur Opera',
          category: 'concert',
          date_time: futureIso(20),
          ticket_price: 400,
        })
      );

    const byNameAndCategory = await request(ctx.app)
      .get('/api/events/search')
      .query({ name: 'summit', category: 'conference' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byNameAndCategory.status).toBe(200);
    expect(byNameAndCategory.body.events).toHaveLength(1);
    expect(byNameAndCategory.body.events[0].event_code).toBe('SRCH-1');

    const byVenueAndPrice = await request(ctx.app)
      .get('/api/events/search')
      .query({ venue: 'jaipur', minPrice: 200, maxPrice: 600 })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byVenueAndPrice.status).toBe(200);
    expect(byVenueAndPrice.body.events).toHaveLength(1);
    expect(byVenueAndPrice.body.events[0].event_code).toBe('SRCH-2');

    const byDateRange = await request(ctx.app)
      .get('/api/events/search')
      .query({ startDate: futureIso(1), endDate: futureIso(10) })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byDateRange.status).toBe(200);
    expect(byDateRange.body.events).toHaveLength(1);
    expect(byDateRange.body.events[0].event_code).toBe('SRCH-1');
  });
});