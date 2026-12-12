import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app';
import { createUserAndToken, buildEventPayload } from './helpers';
import { Event } from '../models/Event';
import { Booking } from '../models/Booking';

describe('POST /api/bookings/:id/cancel', () => {
  let user1Auth: any;
  let user2Auth: any;
  let event: any;

  beforeEach(async () => {
    user1Auth = await createUserAndToken('user');
    user2Auth = await createUserAndToken('user');
    event = await Event.create(buildEventPayload({ seatsAvailable: 10 }));
  });

  it('should return 200, cancel booking, and restore seats', async () => {
    const bookingRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user1Auth.token}`)
      .send({ tickets: 3 });

    const bookingId = bookingRes.body.booking._id;

    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user1Auth.token}`);

    expect(res.status).toBe(200);

    const updatedBooking = await Booking.findById(bookingId);
    expect(updatedBooking?.status).toBe('cancelled');

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent?.seatsAvailable).toBe(10);
  });

  it('should return 403 when another user tries to cancel', async () => {
    const bookingRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user1Auth.token}`)
      .send({ tickets: 3 });

    const bookingId = bookingRes.body.booking._id;

    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user2Auth.token}`);

    expect(res.status).toBe(403);

    const booking = await Booking.findById(bookingId);
    expect(booking?.status).toBe('confirmed');

    const eventCheck = await Event.findById(event._id);
    expect(eventCheck?.seatsAvailable).toBe(7);
  });

  it('should return 400 for malformed id and 404 for non-existent booking', async () => {
    const resMalformed = await request(app)
      .post('/api/bookings/invalid-id/cancel')
      .set('Authorization', `Bearer ${user1Auth.token}`);
    expect(resMalformed.status).toBe(400);

    const nonExistentId = new mongoose.Types.ObjectId().toString();
    const resNotFound = await request(app)
      .post(`/api/bookings/${nonExistentId}/cancel`)
      .set('Authorization', `Bearer ${user1Auth.token}`);
    expect(resNotFound.status).toBe(404);
  });

  it('should return 401 without token', async () => {
    const res = await request(app).post('/api/bookings/some-id/cancel');
    expect(res.status).toBe(401);
  });

  it('should return 400/409 when event has already started', async () => {
    const pastEvent = await Event.create(buildEventPayload({
        eventCode: 'PAST_EVT',
        dateTime: new Date(Date.now() - 86400000),
        seatsAvailable: 10
    }));

    // Create booking via helper or direct mock as we can't book past events now
    const booking = await Booking.create({
        user: user1Auth.user._id,
        event: pastEvent._id,
        tickets: 2,
        pricePerTicket: 100,
        totalPrice: 200,
        status: 'confirmed'
    });

    const res = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${user1Auth.token}`);

    expect([400, 409]).toContain(res.status);

    const checkBooking = await Booking.findById(booking._id);
    expect(checkBooking?.status).toBe('confirmed');

    const checkEvent = await Event.findById(pastEvent._id);
    expect(checkEvent?.seatsAvailable).toBe(10);
  });

  it('should return 409 on second cancel', async () => {
    const bookingRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user1Auth.token}`)
      .send({ tickets: 3 });
    const bookingId = bookingRes.body.booking._id;

    await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user1Auth.token}`);

    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user1Auth.token}`);

    expect(res.status).toBe(409);

    const checkEvent = await Event.findById(event._id);
    expect(checkEvent?.seatsAvailable).toBe(10);
  });

  it('should handle concurrency: 5 parallel cancel requests', async () => {
    const bookingRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user1Auth.token}`)
      .send({ tickets: 3 });
    const bookingId = bookingRes.body.booking._id;

    const requests = Array.from({ length: 5 }, () =>
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Auth.token}`)
    );

    const results = await Promise.all(requests);

    const success = results.filter(r => r.status === 200);
    expect(success.length).toBe(1);

    const checkEvent = await Event.findById(event._id);
    expect(checkEvent?.seatsAvailable).toBe(10);
  });

  it('should free seats so a new booking can use them', async () => {
    // 1. Fill event
    await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user1Auth.token}`)
      .send({ tickets: 10 });

    // 2. Cancel a booking
    const bookingRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user2Auth.token}`)
      .send({ tickets: 1 }); // Wait, need to book first. Let's simplify.

    // Actually, simple way: book all, cancel 1, try booking 1
    // Re-setup
    await Event.findByIdAndUpdate(event._id, { seatsAvailable: 10 });
    const b1 = await request(app).post(`/api/events/${event._id}/book`).set('Authorization', `Bearer ${user1Auth.token}`).send({ tickets: 10 });

    await request(app).post(`/api/bookings/${b1.body.booking._id}/cancel`).set('Authorization', `Bearer ${user1Auth.token}`);

    const res = await request(app).post(`/api/events/${event._id}/book`).set('Authorization', `Bearer ${user2Auth.token}`).send({ tickets: 5 });
    expect(res.status).toBe(201);
  });
});
