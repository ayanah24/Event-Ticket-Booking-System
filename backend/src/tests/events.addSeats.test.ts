import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app';
import { createUserAndToken, buildEventPayload } from './helpers';
import { Event } from '../models/Event';
import { Booking } from '../models/Booking';

describe('POST /api/events/:id/add-seats', () => {
  let adminToken: string;
  let userToken: string;
  let event: any;

  beforeEach(async () => {
    adminToken = (await createUserAndToken('admin')).token;
    userToken = (await createUserAndToken('user')).token;

    event = await Event.create(buildEventPayload({ seatsAvailable: 10 }));
  });

  it('should return 200 and increase seatsAvailable for an admin', async () => {
    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(15);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent?.seatsAvailable).toBe(15);
  });

  it('should return 401 without token and 403 for a normal user', async () => {
    const resNoToken = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .send({ seats: 5 });
    expect(resNoToken.status).toBe(401);

    const resUserToken = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 5 });
    expect(resUserToken.status).toBe(403);

    const unchangedEvent = await Event.findById(event._id);
    expect(unchangedEvent?.seatsAvailable).toBe(10);
  });

  it('should return 400 for missing, 0, negative, decimal, or string seats', async () => {
    const invalidValues = [undefined, null, '', 0, -5, 2.5, '10'];

    for (const seats of invalidValues) {
      const response = await request(app)
        .post(`/api/events/${event._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats });

      expect(response.status).toBe(400);
    }

    const unchangedEvent = await Event.findById(event._id);
    expect(unchangedEvent?.seatsAvailable).toBe(10);
  });

  it('should return 400 for a malformed id and 404 for a non-existent event', async () => {
    const resMalformed = await request(app)
      .post('/api/events/invalid-id/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });
    expect(resMalformed.status).toBe(400);

    const nonExistentId = new mongoose.Types.ObjectId().toString();
    const resNotFound = await request(app)
      .post(`/api/events/${nonExistentId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });
    expect(resNotFound.status).toBe(404);
  });

  it('should make a sold-out event bookable again after adding seats', async () => {
    // 1. Make it sold out
    await Event.findByIdAndUpdate(event._id, { seatsAvailable: 0 });

    // 2. Verify booking fails
    const resBookFail = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect([400, 409]).toContain(resBookFail.status);

    // 3. Add seats
    const resAddSeats = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(resAddSeats.status).toBe(200);

    // 4. Verify booking succeeds
    const resBookSuccess = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(resBookSuccess.status).toBe(201);

    const finalEvent = await Event.findById(event._id);
    expect(finalEvent?.seatsAvailable).toBe(9);
  });
});
