import request from 'supertest';
import app from '../app';
import { createUserAndToken, buildEventPayload } from './helpers';

describe('POST /api/events', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    adminToken = (await createUserAndToken('admin')).token;
    userToken = (await createUserAndToken('user')).token;
  });

  it('should return 201 for an admin', async () => {
    const payload = buildEventPayload();
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body.event.eventCode).toBe(payload.eventCode);
  });

  it('should return 401 without token', async () => {
    const response = await request(app).post('/api/events').send(buildEventPayload());
    expect(response.status).toBe(401);
  });

  it('should return 403 for a normal user', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(buildEventPayload());
    expect(response.status).toBe(403);
  });

  it('should return 409 for duplicate eventCode (case-insensitive/trimmed)', async () => {
    const payload = buildEventPayload({ eventCode: 'DUPE' });
    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(payload);

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...payload, eventCode: '  dupe  ' });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/already exists/i);
  });

  it('should return 400 for validation errors', async () => {
    // Missing fields, invalid category, negative price/seats, invalid date, past date
    const invalidPayloads = [
      { eventCode: '' }, // Missing name
      { category: 'invalid' }, // Invalid category
      { price: -1 }, // Negative price
      { seatsAvailable: -1 }, // Negative seats
      { seatsAvailable: 1.5 }, // Non-integer
      { dateTime: 'invalid-date' }, // Invalid date
      { dateTime: new Date(Date.now() - 86400000).toISOString() }, // Past date
    ];

    for (const partial of invalidPayloads) {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...buildEventPayload(), ...partial });
      expect(response.status).toBe(400);
    }
  });
});
