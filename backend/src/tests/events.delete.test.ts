import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app';
import { createUserAndToken, buildEventPayload } from './helpers';
import { Event } from '../models/Event';

describe('DELETE /api/events/:id', () => {
  let adminToken: string;
  let userToken: string;
  let existingEvent: any;

  beforeEach(async () => {
    adminToken = (await createUserAndToken('admin')).token;
    userToken = (await createUserAndToken('user')).token;

    existingEvent = await Event.create(buildEventPayload({ eventCode: 'EVT001' }));
  });

  it('should return 200 or 204 on success and remove event from DB', async () => {
    const response = await request(app)
      .delete(`/api/events/${existingEvent._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect([200, 204]).toContain(response.status);

    const eventInDb = await Event.findById(existingEvent._id);
    expect(eventInDb).toBeNull();
  });

  it('should return 404 for a non-existent id', async () => {
    const nonExistentId = new mongoose.Types.ObjectId().toString();
    const response = await request(app)
      .delete(`/api/events/${nonExistentId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
    expect(response.body.error.message).toMatch(/not found/i);
  });

  it('should return 400 for a malformed id', async () => {
    const response = await request(app)
      .delete('/api/events/invalid-id')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(400);
  });

  it('should return 401 without token', async () => {
    const response = await request(app).delete(`/api/events/${existingEvent._id}`);
    expect(response.status).toBe(401);
  });

  it('should return 403 for a normal user', async () => {
    const response = await request(app)
      .delete(`/api/events/${existingEvent._id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(403);
  });
});
