import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app';
import { createUserAndToken, buildEventPayload } from './helpers';
import { Event } from '../models/Event';
import { Booking } from '../models/Booking';

describe('POST /api/events/:id/book', () => {
  let userToken: string;
  let user: any;
  let event: any;

  beforeEach(async () => {
    const userAuth = await createUserAndToken('user');
    userToken = userAuth.token;
    user = userAuth.user;

    event = await Event.create(buildEventPayload({ price: 100, seatsAvailable: 5 }));
  });

  it('should return 201, store booking with correct fields, and decrease seatsAvailable', async () => {
    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('booking');

    const booking = response.body.booking;
    expect(booking.user.toString() || booking.user).toBe(user._id.toString());
    expect(booking.event.toString() || booking.event).toBe(event._id.toString());
    expect(booking.tickets).toBe(2);
    expect(booking.pricePerTicket).toBe(100);
    expect(booking.totalPrice).toBe(200);
    expect(booking.status).toBe('confirmed');
    expect(booking).toHaveProperty('bookedAt');

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent?.seatsAvailable).toBe(3);
  });

  it('should maintain price snapshot even if event price changes afterwards', async () => {
    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(201);
    const bookingId = response.body.booking._id;

    // Change event price
    await Event.findByIdAndUpdate(event._id, { price: 250 });

    const booking = await Booking.findById(bookingId);
    expect(booking?.pricePerTicket).toBe(100);
    expect(booking?.totalPrice).toBe(100);
  });

  it('should return 401 without token', async () => {
    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .send({ tickets: 1 });

    expect(response.status).toBe(401);
    const unchangedEvent = await Event.findById(event._id);
    expect(unchangedEvent?.seatsAvailable).toBe(5);
    const bookingCount = await Booking.countDocuments();
    expect(bookingCount).toBe(0);
  });

  it('should return 400 for missing, 0, negative, decimal, string, or NaN tickets', async () => {
    const invalidValues = [undefined, null, '', 0, -1, 1.5, '2', NaN, 'abc'];

    for (const tickets of invalidValues) {
      const response = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets });

      expect(response.status).toBe(400);
    }

    const unchangedEvent = await Event.findById(event._id);
    expect(unchangedEvent?.seatsAvailable).toBe(5);
    const bookingCount = await Booking.countDocuments();
    expect(bookingCount).toBe(0);
  });

  it('should return 409 (or 400) when tickets > seatsAvailable and leave seats/bookings unchanged', async () => {
    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 6 });

    expect([400, 409]).toContain(response.status);
    expect(response.body).toHaveProperty('error');

    const unchangedEvent = await Event.findById(event._id);
    expect(unchangedEvent?.seatsAvailable).toBe(5);
    const bookingCount = await Booking.countDocuments();
    expect(bookingCount).toBe(0);
  });

  it('should succeed when booking exactly remaining seats, then fail when sold out', async () => {
    const response1 = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 5 });

    expect(response1.status).toBe(201);
    const eventAfter = await Event.findById(event._id);
    expect(eventAfter?.seatsAvailable).toBe(0);

    const response2 = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect([400, 409]).toContain(response2.status);
    const bookingCount = await Booking.countDocuments();
    expect(bookingCount).toBe(1);
  });

  it('should reject booking for a past event with a clear message', async () => {
    // Insert past event directly via model to bypass validation
    const pastEvent = await Event.collection.insertOne({
      eventCode: 'PAST01',
      name: 'Past Event',
      venue: 'Old Hall',
      category: 'concert',
      dateTime: new Date(Date.now() - 86400000),
      price: 100,
      seatsAvailable: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const response = await request(app)
      .post(`/api/events/${pastEvent.insertedId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/past|expired|invalid/i);

    const unchangedEvent = await Event.findById(pastEvent.insertedId);
    expect(unchangedEvent?.seatsAvailable).toBe(10);
    const bookingCount = await Booking.countDocuments();
    expect(bookingCount).toBe(0);
  });

  it('should return 400 for a malformed event id and 404 for a non-existent event', async () => {
    const resMalformed = await request(app)
      .post('/api/events/invalid-id/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(resMalformed.status).toBe(400);

    const nonExistentId = new mongoose.Types.ObjectId().toString();
    const resNotFound = await request(app)
      .post(`/api/events/${nonExistentId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(resNotFound.status).toBe(404);
  });

  it('should handle concurrent requests correctly: event with 5 seats, 10 parallel requests of 1 ticket each', async () => {
    const requests = Array.from({ length: 10 }, () =>
      request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 })
    );

    const results = await Promise.all(requests);

    const successes = results.filter((r) => r.status === 201);
    const failures = results.filter((r) => r.status === 400 || r.status === 409);

    expect(successes.length).toBe(5);
    expect(failures.length).toBe(5);

    const finalEvent = await Event.findById(event._id);
    expect(finalEvent?.seatsAvailable).toBe(0);

    const totalBookings = await Booking.countDocuments({ event: event._id });
    expect(totalBookings).toBe(5);
  });
});
