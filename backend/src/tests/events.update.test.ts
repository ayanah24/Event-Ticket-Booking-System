import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app';
import { createUserAndToken, buildEventPayload } from './helpers';
import { Event } from '../models/Event';

describe('PUT /api/events/:id', () => {
  let adminToken: string;
  let userToken: string;
  let existingEvent: any;
  let secondEvent: any;

  beforeEach(async () => {
    adminToken = (await createUserAndToken('admin')).token;
    userToken = (await createUserAndToken('user')).token;

    existingEvent = await Event.create(buildEventPayload({ eventCode: 'EVT001' }));
    secondEvent = await Event.create(buildEventPayload({ eventCode: 'EVT002' }));
  });

  it('should return 200 and update fields (partial updates allowed) for admin', async () => {
    const response = await request(app)
      .put(`/api/events/${existingEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Concert Name', price: 150 });

    expect(response.status).toBe(200);
    expect(response.body.event.name).toBe('Updated Concert Name');
    expect(response.body.event.price).toBe(150);
    expect(response.body.event.eventCode).toBe('EVT001'); // Unchanged
  });

  it('should return 200 when keeping its own eventCode', async () => {
    const response = await request(app)
      .put(`/api/events/${existingEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT001', price: 200 });

    expect(response.status).toBe(200);
    expect(response.body.event.price).toBe(200);
  });

  it('should return 409 if the new eventCode belongs to a DIFFERENT event', async () => {
    const response = await request(app)
      .put(`/api/events/${existingEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT002' });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/already exists/i);
  });

  it('should return 400 for invalid payload or past dateTime', async () => {
    const response1 = await request(app)
      .put(`/api/events/${existingEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: -10 });
    expect(response1.status).toBe(400);

    const response2 = await request(app)
      .put(`/api/events/${existingEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ dateTime: new Date(Date.now() - 86400000).toISOString() });
    expect(response2.status).toBe(400);
  });

  it('should return 400 for malformed id', async () => {
    const response = await request(app)
      .put('/api/events/invalid-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'New Name' });

    expect(response.status).toBe(400);
  });

  it('should return 404 for non-existent id', async () => {
    const nonExistentId = new mongoose.Types.ObjectId().toString();
    const response = await request(app)
      .put(`/api/events/${nonExistentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'New Name' });

    expect(response.status).toBe(404);
    expect(response.body.error.message).toMatch(/not found/i);
  });

  it('should return 401 without token', async () => {
    const response = await request(app)
      .put(`/api/events/${existingEvent._id}`)
      .send({ name: 'New Name' });

    expect(response.status).toBe(401);
  });

  it('should return 403 for a normal user', async () => {
    const response = await request(app)
      .put(`/api/events/${existingEvent._id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'New Name' });

    expect(response.status).toBe(403);
  });
});
