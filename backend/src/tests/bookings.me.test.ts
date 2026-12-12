import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app';
import { createUserAndToken, buildEventPayload } from './helpers';
import { Event } from '../models/Event';
import { Booking } from '../models/Booking';

describe('GET /api/bookings/me', () => {
  let user1Auth: any;
  let user2Auth: any;
  let event1: any;
  let event2: any;

  beforeEach(async () => {
    user1Auth = await createUserAndToken('user');
    user2Auth = await createUserAndToken('user');

    event1 = await Event.create(buildEventPayload({ eventCode: 'EVT001', name: 'Concert 1', dateTime: new Date(Date.now() + 86400000) }));
    event2 = await Event.create(buildEventPayload({ eventCode: 'EVT002', name: 'Concert 2', dateTime: new Date(Date.now() + 172800000) }));
  });

  it('should return only the logged-in user bookings with populated event summary and canCancel flag, sorted descending by bookedAt', async () => {
    // User 1 makes 2 bookings
    await request(app)
      .post(`/api/events/${event1._id}/book`)
      .set('Authorization', `Bearer ${user1Auth.token}`)
      .send({ tickets: 1 });

    // Small delay to ensure distinct bookedAt
    await new Promise((resolve) => setTimeout(resolve, 10));

    await request(app)
      .post(`/api/events/${event2._id}/book`)
      .set('Authorization', `Bearer ${user1Auth.token}`)
      .send({ tickets: 2 });

    // User 2 makes 1 booking
    await request(app)
      .post(`/api/events/${event1._id}/book`)
      .set('Authorization', `Bearer ${user2Auth.token}`)
      .send({ tickets: 1 });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user1Auth.token}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('bookings');
    expect(response.body.bookings.length).toBe(2);

    // Sorted descending by bookedAt (EVT002 booked last should be first)
    expect(response.body.bookings[0].event._id.toString() || response.body.bookings[0].event).toBe(event2._id.toString());
    expect(response.body.bookings[1].event._id.toString() || response.body.bookings[1].event).toBe(event1._id.toString());

    // Check event summary & canCancel
    const bookingEvt2 = response.body.bookings[0];
    expect(bookingEvt2.event).toHaveProperty('eventCode', 'EVT002');
    expect(bookingEvt2.event).toHaveProperty('name', 'Concert 2');
    expect(bookingEvt2.event).toHaveProperty('venue');
    expect(bookingEvt2.event).toHaveProperty('dateTime');
    expect(bookingEvt2.canCancel).toBe(true);
  });

  it('should return an empty array when the user has no bookings', async () => {
    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user1Auth.token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toEqual([]);
  });

  it('should return 401 without token', async () => {
    const response = await request(app).get('/api/bookings/me');
    expect(response.status).toBe(401);
  });
});
