import fs from 'node:fs';
import request from 'supertest';
import { describe, it, expect, afterEach } from 'vitest';
import { createTestContext } from './helpers.js';

describe('Health Check & Database Initialization', () => {
  let ctx;

  afterEach(() => {
    if (ctx) {
      ctx.cleanup();
      ctx = null;
    }
  });

  it('GET /api/health returns 200 and confirms database connectivity', async () => {
    ctx = createTestContext();

    const res = await request(ctx.app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });

  it('creates a real SQLite file on disk with users, events, and bookings tables', () => {
    ctx = createTestContext();

    expect(fs.existsSync(ctx.dbPath)).toBe(true);

    const tables = ctx.db
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all()
      .map((row) => row.name);

    expect(tables).toContain('users');
    expect(tables).toContain('events');
    expect(tables).toContain('bookings');
  });
});
