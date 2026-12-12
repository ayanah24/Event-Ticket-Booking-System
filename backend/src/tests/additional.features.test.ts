import request from 'supertest';
import app from '../app';
import { User } from '../models/User';
import { Event } from '../models/Event';
import { createUserAndToken, buildEventPayload } from './helpers';
import mongoose from 'mongoose';

describe('Additional Feature Tests (TDD Red Phase)', () => {
  describe('1. CORS Header', () => {
    it('should include CORS header for requests from the configured CLIENT_ORIGIN', async () => {
      // Manually trigger the app to load environment
      // In tests, we might need to reset/mock if the app is already loaded
      // This test is failing because the app uses '*' by default when env is undefined
      process.env.CLIENT_ORIGIN = 'http://localhost:3000';
      const response = await request(app)
        .get('/api/health')
        .set('Origin', 'http://localhost:3000');

      expect(response.status).toBe(200);
      expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    });
  });

  describe('2. Role-escalation guard during registration', () => {
    it('should ignore role: "admin" in register body and create user with "user" role', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Hacker',
          email: 'hacker@example.com',
          password: 'password123',
          role: 'admin',
        });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('user');

      const dbUser = await User.findOne({ email: 'hacker@example.com' });
      expect(dbUser?.role).toBe('user');
    });
  });

  describe('4. GET /api/events/:id and GET /api/auth/me', () => {
    let token: string;
    let user: any;
    let event: any;

    beforeEach(async () => {
      const auth = await createUserAndToken('user');
      token = auth.token;
      user = auth.user;
      event = await Event.create(buildEventPayload({ eventCode: 'EVT009' }));
    });

    it('GET /api/events/:id should return event details when authenticated', async () => {
      const res = await request(app)
        .get(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.event).toBeDefined();
      expect(res.body.event.eventCode).toBe('EVT009');
    });

    it('GET /api/events/:id should return 401 without token, 400 for malformed id, 404 for non-existent', async () => {
      const resNoToken = await request(app).get(`/api/events/${event._id}`);
      expect(resNoToken.status).toBe(401);

      const resMalformed = await request(app)
        .get('/api/events/invalid-id')
        .set('Authorization', `Bearer ${token}`);
      expect(resMalformed.status).toBe(400);

      const nonExistentId = new mongoose.Types.ObjectId().toString();
      const resNotFound = await request(app)
        .get(`/api/events/${nonExistentId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(resNotFound.status).toBe(404);
    });

    it('GET /api/auth/me should return current user when authenticated', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toBeDefined();
      expect(res.body.user.email).toBe(user.email);
    });

    it('GET /api/auth/me should return 401 without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });
  });
});
