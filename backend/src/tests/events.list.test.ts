import request from 'supertest';
import app from '../app';
import { Event } from '../models/Event';
import { createUserAndToken } from './helpers';

const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const insertEvent = (overrides: Record<string, unknown> = {}) =>
  Event.create({
    eventCode: 'DEFAULT',
    name: 'Test Event',
    venue: 'Test Venue',
    category: 'concert',
    dateTime: daysFromNow(1),
    price: 100,
    seatsAvailable: 50,
    ...overrides,
  });

describe('GET /api/events', () => {
  let token: string;

  beforeEach(async () => {
    token = (await createUserAndToken()).token;
  });

  it('returns only upcoming events sorted by dateTime ascending', async () => {
    const later = await insertEvent({ eventCode: 'LATER', dateTime: daysFromNow(3) });
    const earlier = await insertEvent({ eventCode: 'EARLIER', dateTime: daysFromNow(1) });
    await insertEvent({ eventCode: 'PAST', dateTime: daysFromNow(-1) });

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { _id: string }) => event._id)).toEqual([
      earlier._id.toString(),
      later._id.toString(),
    ]);
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
  });
});
