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

describe('GET /api/events/search', () => {
  let token: string;

  beforeEach(async () => {
    token = (await createUserAndToken()).token;
  });

  it('supports case-insensitive partial name and venue matches', async () => {
    const matching = await insertEvent({
      eventCode: 'MATCHING',
      name: 'Summer Jazz Festival',
      venue: 'Grand Arena',
    });
    await insertEvent({ eventCode: 'OTHER', name: 'Winter Jazz', venue: 'Small Theatre' });

    const response = await request(app)
      .get('/api/events/search')
      .query({ name: 'JAZZ', venue: 'arena' })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { _id: string }) => event._id)).toEqual([
      matching._id.toString(),
    ]);
  });

  it('combines exact category, inclusive date range, and inclusive price range with AND', async () => {
    const startDate = daysFromNow(2);
    const endDate = daysFromNow(4);
    const startBoundary = await insertEvent({
      eventCode: 'START-BOUNDARY',
      category: 'conference',
      dateTime: startDate,
      price: 50,
    });
    const endBoundary = await insertEvent({
      eventCode: 'END-BOUNDARY',
      category: 'conference',
      dateTime: endDate,
      price: 50,
    });
    await insertEvent({ eventCode: 'OUTSIDE-DATE', category: 'conference', dateTime: daysFromNow(5), price: 50 });
    await insertEvent({ eventCode: 'OUTSIDE-PRICE', category: 'conference', dateTime: daysFromNow(3), price: 51 });
    await insertEvent({ eventCode: 'WRONG-CATEGORY', category: 'concert', dateTime: daysFromNow(3), price: 50 });

    const response = await request(app)
      .get('/api/events/search')
      .query({
        category: 'conference',
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        minPrice: '50',
        maxPrice: '50',
      })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { _id: string }) => event._id)).toEqual(
      expect.arrayContaining([startBoundary._id.toString(), endBoundary._id.toString()])
    );
    expect(response.body.events).toHaveLength(2);
  });

  it('excludes past events even when they otherwise match', async () => {
    const upcoming = await insertEvent({ eventCode: 'UPCOMING', name: 'Town Hall Meeting' });
    await insertEvent({ eventCode: 'PAST', name: 'Town Hall Meeting', dateTime: daysFromNow(-1) });

    const response = await request(app)
      .get('/api/events/search')
      .query({ name: 'town hall' })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { _id: string }) => event._id)).toEqual([
      upcoming._id.toString(),
    ]);
  });

  it('treats regex characters in name and venue as literal text', async () => {
    const literalName = await insertEvent({ eventCode: 'LITERAL-NAME', name: 'Rock (Live)', venue: 'Main Hall' });
    const literalVenue = await insertEvent({ eventCode: 'LITERAL-VENUE', name: 'Music Night', venue: 'A.* Arena' });
    await insertEvent({ eventCode: 'REGEX-NAME-MATCH', name: 'Rock Live', venue: 'Other Hall' });
    await insertEvent({ eventCode: 'REGEX-VENUE-MATCH', name: 'Other Night', venue: 'Azz Arena' });

    const nameResponse = await request(app)
      .get('/api/events/search')
      .query({ name: '(' })
      .set('Authorization', `Bearer ${token}`);
    const venueResponse = await request(app)
      .get('/api/events/search')
      .query({ venue: '.*' })
      .set('Authorization', `Bearer ${token}`);

    expect(nameResponse.status).toBe(200);
    expect(nameResponse.body.events.map((event: { _id: string }) => event._id)).toEqual([
      literalName._id.toString(),
    ]);
    expect(venueResponse.status).toBe(200);
    expect(venueResponse.body.events.map((event: { _id: string }) => event._id)).toEqual([
      literalVenue._id.toString(),
    ]);
  });

  it.each([
    ['invalid category', { category: 'party' }],
    ['invalid start date', { startDate: 'not-a-date' }],
    ['invalid end date', { endDate: 'not-a-date' }],
    ['non-numeric minimum price', { minPrice: 'free' }],
    ['non-numeric maximum price', { maxPrice: 'free' }],
    ['minimum price greater than maximum price', { minPrice: '101', maxPrice: '100' }],
    ['start date after end date', { startDate: daysFromNow(3).toISOString(), endDate: daysFromNow(2).toISOString() }],
  ])('returns 400 for %s', async (_description, query) => {
    const response = await request(app)
      .get('/api/events/search')
      .query(query)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/events/search');

    expect(response.status).toBe(401);
  });

  it('is handled as the search route rather than an event id route', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([]);
  });
});
