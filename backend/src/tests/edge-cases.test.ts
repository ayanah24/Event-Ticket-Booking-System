import request from 'supertest';
import app from '../app';
import { Booking } from '../models/Booking';
import { Event } from '../models/Event';
import { User } from '../models/User';
import { buildEventPayload, createUserAndToken } from './helpers';
import { createBooking, cancelBooking } from '../services/bookingService';
import { signToken } from '../utils/jwt';

describe('booking and event edge cases', () => {
  it('keeps a booking price snapshot when an admin raises the event price', async () => {
    const user = await createUserAndToken('user');
    const admin = await createUserAndToken('admin');
    const event = await Event.create(buildEventPayload({ price: 125, seatsAvailable: 4 }));

    const bookingResponse = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 2 });
    expect(bookingResponse.status).toBe(201);
    const bookingId = bookingResponse.body.booking._id;

    const updateResponse = await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ price: 300 });
    expect(updateResponse.status).toBe(200);

    const savedBooking = await Booking.findById(bookingId);
    expect(savedBooking?.pricePerTicket).toBe(125);
    expect(savedBooking?.totalPrice).toBe(250);
    expect((await Event.findById(event._id))?.price).toBe(300);
  });

  it('rejects an admin update that would make available seats negative', async () => {
    const admin = await createUserAndToken('admin');
    const event = await Event.create(buildEventPayload({ seatsAvailable: 6 }));

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ seatsAvailable: -1 });

    expect(response.status).toBe(400);
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(6);
  });

  it('rejects deleting an event while confirmed bookings exist', async () => {
    const admin = await createUserAndToken('admin');
    const user = await createUserAndToken('user');
    const event = await Event.create(buildEventPayload());
    await Booking.create({
      user: user.user._id,
      event: event._id,
      tickets: 1,
      pricePerTicket: event.price,
      totalPrice: event.price,
      status: 'confirmed',
    });

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${admin.token}`);

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/confirmed booking/i);
    expect(await Event.findById(event._id)).not.toBeNull();
  });

  it('rejects booking when the event start time equals the current time', async () => {
    const user = await createUserAndToken('user');
    const eventStart = new Date('2032-06-01T12:00:00.000Z');
    jest.useFakeTimers({ now: eventStart, doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
    try {
      const event = await Event.create(buildEventPayload({ dateTime: eventStart, seatsAvailable: 2 }));
      await expect(createBooking(event._id.toString(), user.user._id.toString(), 1))
        .rejects.toMatchObject({ statusCode: 400, message: expect.stringMatching(/past/i) });
      expect((await Event.findById(event._id))?.seatsAvailable).toBe(2);
      expect(await Booking.countDocuments({ event: event._id })).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it('rejects cancellation exactly at the event start time', async () => {
    const user = await createUserAndToken('user');
    const eventStart = new Date('2032-06-01T12:00:00.000Z');
    jest.useFakeTimers({ now: eventStart, doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
    try {
      const event = await Event.create(buildEventPayload({ dateTime: eventStart, seatsAvailable: 3 }));
      const booking = await Booking.create({
        user: user.user._id,
        event: event._id,
        tickets: 1,
        pricePerTicket: event.price,
        totalPrice: event.price,
        status: 'confirmed',
      });

      await expect(cancelBooking(booking._id.toString(), user.user._id.toString()))
        .rejects.toMatchObject({ statusCode: 400, message: expect.stringMatching(/already started/i) });
      expect((await Booking.findById(booking._id))?.status).toBe('confirmed');
      expect((await Event.findById(event._id))?.seatsAvailable).toBe(3);
    } finally {
      jest.useRealTimers();
    }
  });

  it('allows a user to book again after cancelling and keeps seats consistent', async () => {
    const user = await createUserAndToken('user');
    const event = await Event.create(buildEventPayload({ seatsAvailable: 2 }));
    const firstBooking = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 1 });
    expect(firstBooking.status).toBe(201);
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(1);

    const cancellation = await request(app)
      .post(`/api/bookings/${firstBooking.body.booking._id}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);
    expect(cancellation.status).toBe(200);
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(2);

    const secondBooking = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 1 });
    expect(secondBooking.status).toBe(201);
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(1);
    expect(await Booking.countDocuments({ event: event._id, status: 'confirmed' })).toBe(1);
    expect(await Booking.countDocuments({ event: event._id, status: 'cancelled' })).toBe(1);
  });

  it.each([1_000_000_000, Number.MAX_SAFE_INTEGER + 1])('rejects an excessive ticket count (%s)', async (tickets) => {
    const user = await createUserAndToken('user');
    const event = await Event.create(buildEventPayload({ seatsAvailable: 10 }));

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets });

    expect(response.status).toBe(400);
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(10);
    expect(await Booking.countDocuments({ event: event._id })).toBe(0);
  });

  it('allows only one of two users to book the last seat in parallel', async () => {
    const uniqueSuffix = `${Date.now()}-${Math.random()}`;
    const users = await Promise.all(['a', 'b'].map((suffix) => User.create({
      name: `Edge User ${suffix}`,
      email: `edge-${suffix}-${uniqueSuffix}@example.com`,
      password: 'password123',
      role: 'user',
    })));
    const tokens = users.map((user) => signToken({ id: user._id.toString(), role: user.role }));
    const event = await Event.create(buildEventPayload({ seatsAvailable: 1 }));

    const responses = await Promise.all(tokens.map((token) => request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 })));

    expect(responses.filter((response) => response.status === 201)).toHaveLength(1);
    expect(responses.filter((response) => [400, 409].includes(response.status))).toHaveLength(1);
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(0);
    expect(await Booking.countDocuments({ event: event._id })).toBe(1);
  });

  it('keeps seat accounting correct after cancel, add-seats, and a new booking', async () => {
    const user = await createUserAndToken('user');
    const nextUser = await createUserAndToken('user');
    const admin = await createUserAndToken('admin');
    const event = await Event.create(buildEventPayload({ seatsAvailable: 2 }));

    const booking = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 2 });
    expect(booking.status).toBe(201);
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(0);

    const cancellation = await request(app)
      .post(`/api/bookings/${booking.body.booking._id}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);
    expect(cancellation.status).toBe(200);
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(2);

    const added = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ seats: 3 });
    expect(added.status).toBe(200);
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(5);

    const nextBooking = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${nextUser.token}`)
      .send({ tickets: 4 });
    expect(nextBooking.status).toBe(201);
    expect((await Event.findById(event._id))?.seatsAvailable).toBe(1);
  });
});
