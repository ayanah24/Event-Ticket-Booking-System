import request from 'supertest';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { errorHandler } from '../middleware/errorHandler';
import { createUserAndToken, buildEventPayload } from './helpers';
import { registerSchema, loginSchema } from '../validators/authValidator';
import { createEventSchema, searchEventsQuerySchema, updateEventSchema } from '../validators/eventValidator';
import { createBookingSchema } from '../validators/bookingValidator';
import { addSeatsSchema } from '../validators/addSeatsValidator';

const environmentKeys = [
  'NODE_ENV',
  'CLIENT_ORIGIN',
  'TRUST_PROXY_HOPS',
  'AUTH_RATE_LIMIT_MAX',
  'AUTH_RATE_LIMIT_WINDOW_MS',
  'API_RATE_LIMIT_MAX',
  'API_RATE_LIMIT_WINDOW_MS',
];

describe('API security hardening', () => {
  const originalEnvironment = new Map(environmentKeys.map((key) => [key, process.env[key]]));
  let app: typeof import('../app').default;

  beforeAll(async () => {
    process.env.NODE_ENV = 'development';
    process.env.CLIENT_ORIGIN = 'http://localhost:5174';
    process.env.TRUST_PROXY_HOPS = '1';
    process.env.AUTH_RATE_LIMIT_MAX = '2';
    process.env.AUTH_RATE_LIMIT_WINDOW_MS = '60000';
    process.env.API_RATE_LIMIT_MAX = '2';
    process.env.API_RATE_LIMIT_WINDOW_MS = '60000';
    app = (await import('../app')).default;
  });

  afterAll(() => {
    for (const key of environmentKeys) {
      const value = originalEnvironment.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it('sets security headers and returns CORS headers only for CLIENT_ORIGIN', async () => {
    const allowed = await request(app).get('/api/health').set('Origin', 'http://localhost:5174');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5174');
    expect(allowed.headers['x-content-type-options']).toBe('nosniff');

    const denied = await request(app).get('/api/health').set('Origin', 'https://attacker.example');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects JSON requests larger than 10 KB', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.10')
      .send({ email: 'person@example.com', password: 'p'.repeat(15_000) });

    expect(response.status).toBe(413);
  });

  it('uses the configurable strict auth rate limit per IP', async () => {
    const login = () => request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.20')
      .send({ email: 'unknown@example.com', password: 'password123' });

    expect((await login()).status).toBe(401);
    expect((await login()).status).toBe(401);
    expect((await login()).status).toBe(429);
  });

  it('applies the configurable general rate limit to non-auth API routes', async () => {
    const health = () => request(app)
      .get('/api/health')
      .set('X-Forwarded-For', '198.51.100.30');

    expect((await health()).status).toBe(200);
    expect((await health()).status).toBe(200);
    expect((await health()).status).toBe(429);
  });

  it('rejects object and array values for login and search strings', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.40')
      .send({ email: { $ne: null }, password: 'password123' });
    expect(login.status).toBe(400);

    const { token } = await createUserAndToken();
    const search = await request(app)
      .get('/api/events/search?name%5B%24ne%5D=x')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Forwarded-For', '198.51.100.41');
    expect(search.status).toBe(400);
  });

  it('returns a generic production response for unknown errors', () => {
    const previousMode = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    errorHandler(
      new Error('Mongo connection string contains private credentials'),
      {} as Request,
      response as unknown as Response,
      jest.fn()
    );

    expect(response.status).toHaveBeenCalledWith(500);
    const body = response.json.mock.calls[0][0];
    expect(body.message).toBe('Internal server error');
    expect(JSON.stringify(body)).not.toContain('private credentials');
    expect(body.stack).toBeUndefined();
    process.env.NODE_ENV = previousMode;
  });

  it('only permits HS256 JWTs and allows a generated test secret when unset in test mode', () => {
    const originalMode = process.env.NODE_ENV;
    const originalSecret = process.env.JWT_SECRET;
    try {
      process.env.NODE_ENV = 'test';
      delete process.env.JWT_SECRET;
      jest.isolateModules(() => {
        expect(() => require('../utils/jwt')).not.toThrow();
      });
      expect(process.env.JWT_SECRET).toHaveLength(64);

      process.env.JWT_SECRET = 's'.repeat(32);
      process.env.NODE_ENV = 'development';
      jest.isolateModules(() => {
        const { verifyToken } = require('../utils/jwt');
        const token = jwt.sign({ id: 'user-id', role: 'admin' }, process.env.JWT_SECRET!, {
          algorithm: 'HS384',
          expiresIn: '1h',
        });
        expect(() => verifyToken(token)).toThrow();
      });

      process.env.NODE_ENV = 'production';
      delete process.env.JWT_SECRET;
      jest.isolateModules(() => {
        expect(() => require('../utils/jwt')).toThrow(/JWT_SECRET/);
      });
    } finally {
      if (originalMode === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = originalMode;
      if (originalSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = originalSecret;
    }
  });

  it('limits string fields and keeps numeric caps on event and booking schemas', () => {
    const event = buildEventPayload();
    expect(createEventSchema.safeParse({ ...event, eventCode: 'C'.repeat(51) }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...event, name: 'N'.repeat(201) }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...event, venue: 'V'.repeat(201) }).success).toBe(false);
    expect(updateEventSchema.safeParse({ name: 'N'.repeat(201) }).success).toBe(false);
    expect(searchEventsQuerySchema.safeParse({ name: 'N'.repeat(201) }).success).toBe(false);
    expect(searchEventsQuerySchema.safeParse({ venue: 'V'.repeat(201) }).success).toBe(false);

    const oversizedEmail = `x@${Array(4).fill('a'.repeat(63)).join('.')}.com`;
    expect(registerSchema.safeParse({ name: 'N'.repeat(101), email: 'user@example.com', password: 'password123' }).success).toBe(false);
    expect(registerSchema.safeParse({ name: 'User', email: oversizedEmail, password: 'password123' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: oversizedEmail, password: 'password123' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'user@example.com', password: 'p'.repeat(129) }).success).toBe(false);
    expect(createBookingSchema.safeParse({ tickets: 1_001 }).success).toBe(false);
    expect(addSeatsSchema.safeParse({ seats: 1_000_001 }).success).toBe(false);
  });
});
