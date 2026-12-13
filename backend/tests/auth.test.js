import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTestContext } from './helpers.js';

describe('Authentication API', () => {
  let ctx;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('registers a standard user by default and returns a JWT token', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({
        name: 'Anvesha',
        email: 'anvesha@example.com',
        password: 'password123',
      });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({
      name: 'Anvesha',
      email: 'anvesha@example.com',
      role: 'user',
    });
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
  });

  it('supports registering an admin user cleanly', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'password123',
        role: 'admin',
      });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('admin');
  });

  it('rejects duplicate email registration with 409 Conflict', async () => {
    await request(ctx.app).post('/api/auth/register').send({
      name: 'First',
      email: 'dup@example.com',
      password: 'password123',
    });

    const res = await request(ctx.app).post('/api/auth/register').send({
      name: 'Second',
      email: 'dup@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/i);
  });

  it('rejects invalid registration input with 400 Bad Request', async () => {
    const res = await request(ctx.app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('logs in an existing user with valid credentials and returns a JWT', async () => {
    await request(ctx.app).post('/api/auth/register').send({
      name: 'Anvesha',
      email: 'login@example.com',
      password: 'password123',
    });

    const res = await request(ctx.app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user.email).toBe('login@example.com');
    expect(res.body.user.password_hash).toBeUndefined();
  });

  it('rejects login with wrong password or unknown email with 401', async () => {
    await request(ctx.app).post('/api/auth/register').send({
      name: 'Anvesha',
      email: 'login@example.com',
      password: 'password123',
    });

    const wrongPass = await request(ctx.app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'wrongpassword',
    });
    expect(wrongPass.status).toBe(401);

    const unknownEmail = await request(ctx.app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'password123',
    });
    expect(unknownEmail.status).toBe(401);
  });

  it('protects /api/auth/me with JWT middleware', async () => {
    const noTokenRes = await request(ctx.app).get('/api/auth/me');
    expect(noTokenRes.status).toBe(401);

    const badTokenRes = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(badTokenRes.status).toBe(401);

    const reg = await request(ctx.app).post('/api/auth/register').send({
      name: 'Anvesha',
      email: 'me@example.com',
      password: 'password123',
    });

    const validRes = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);

    expect(validRes.status).toBe(200);
    expect(validRes.body.user).toMatchObject({
      name: 'Anvesha',
      email: 'me@example.com',
      role: 'user',
    });
  });
});