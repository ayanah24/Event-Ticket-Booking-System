import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app';
import { Booking } from '../models/Booking';
import { Event } from '../models/Event';
import { User } from '../models/User';
import { buildEventPayload, createUserAndToken } from './helpers';

describe('authorization regression coverage', () => {
  describe('admin event routes', () => {
    it.each([
      ['POST', '/api/events'],
      ['POST', '/api/events/:id/add-seats'],
      ['PUT', '/api/events/:id'],
      ['DELETE', '/api/events/:id'],
    ])('%s %s requires an admin', async (method, route) => {
      const { token } = await createUserAndToken('user');
      const event = await Event.create(buildEventPayload());
      const path = route.replace(':id', event._id.toString());
      const makeRequest = (authorization?: string) => {
        const req = method === 'POST' ? request(app).post(path)
          : method === 'PUT' ? request(app).put(path)
            : request(app).delete(path);
        if (authorization) req.set('Authorization', authorization);
        if (method === 'POST' && path === '/api/events') return req.send(buildEventPayload({ eventCode: 'AUTHZ-NEW' }));
        if (path.endsWith('/add-seats')) return req.send({ seats: 1 });
        if (method === 'PUT') return req.send({ name: 'Changed name' });
        return req;
      };

      expect((await makeRequest()).status).toBe(401);
      expect((await makeRequest(`Bearer ${token}`)).status).toBe(403);
    });
  });

  it('prevents one user from cancelling another user\'s booking without changing it or the seats', async () => {
    const owner = await createUserAndToken('user');
    const otherUser = await createUserAndToken('user');
    const event = await Event.create(buildEventPayload({ seatsAvailable: 7 }));
    const booking = await Booking.create({
      user: owner.user._id,
      event: event._id,
      tickets: 3,
      pricePerTicket: event.price,
      totalPrice: event.price * 3,
      status: 'confirmed',
    });

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${otherUser.token}`);

    expect(response.status).toBe(403);
    expect((await Booking.findById(booking._id))?.status).toBe('confirmed');
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(7);
  });

  it('returns only the authenticated user\'s bookings from /bookings/me', async () => {
    const userA = await createUserAndToken('user');
    const userB = await createUserAndToken('user');
    const event = await Event.create(buildEventPayload());
    const [bookingA, bookingB] = await Promise.all([
      Booking.create({ user: userA.user._id, event: event._id, tickets: 1, pricePerTicket: 100, totalPrice: 100 }),
      Booking.create({ user: userB.user._id, event: event._id, tickets: 2, pricePerTicket: 100, totalPrice: 200 }),
    ]);

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userA.token}`);

    expect(response.status).toBe(200);
    const returnedIds = response.body.bookings.map((booking: { _id: string }) => booking._id);
    expect(returnedIds).toEqual([bookingA._id.toString()]);
    expect(returnedIds).not.toContain(bookingB._id.toString());
  });

  it('ignores role: admin during registration and persists a normal user', async () => {
    const email = `role-escalation-${Date.now()}@example.com`;
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Attempted Admin', email, password: 'password123', role: 'admin' });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('user');
    expect((await User.findOne({ email }))?.role).toBe('user');
  });

  it.each([
    ['expired', (userId: string) => jwt.sign({ id: userId, role: 'user' }, process.env.JWT_SECRET!, { algorithm: 'HS256', expiresIn: '-1s' })],
    ['signed with a different secret', (userId: string) => jwt.sign({ id: userId, role: 'user' }, 'different-secret-with-at-least-32-characters', { algorithm: 'HS256', expiresIn: '1h' })],
  ])('rejects a token that is %s', async (_description, makeToken) => {
    const { user } = await createUserAndToken('user');
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${makeToken(user._id.toString())}`);

    expect(response.status).toBe(401);
  });

  it('rejects a validly signed token after its user is deleted', async () => {
    const { user, token } = await createUserAndToken('user');
    await User.findByIdAndDelete(user._id);

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
  });
});
