import { Event } from '../models/Event';
import { SearchEventsQuery } from '../validators/eventValidator';
import { AppError } from '../utils/AppError';
import { buildEventSearchFilter } from '../utils/eventQueryBuilder';

/**
 * Creates a new event.
 *
 * @param eventData - Validated event input payload
 * @returns Created event document
 * @throws AppError 409 if eventCode already exists
 */
export const createEvent = async (eventData: any) => {
  const existingEvent = await Event.findOne({ eventCode: eventData.eventCode });
  if (existingEvent) {
    throw new AppError('Event code already exists', 409);
  }

  try {
    const event = await Event.create(eventData);
    return event;
  } catch (error: any) {
    if (error.code === 11000) {
      throw new AppError('Event code already exists', 409);
    }
    throw error;
  }
};

/** Lists upcoming events in chronological order. */
export const listUpcomingEvents = async () =>
  Event.find({ dateTime: { $gt: new Date() } }).sort({ dateTime: 1 });

/** Searches upcoming events using validated query filters. */
export const searchUpcomingEvents = async (query: SearchEventsQuery) => {
  return Event.find(buildEventSearchFilter(query)).sort({ dateTime: 1 });
};

/** Gets a single event by ID. */
export const getEventById = async (id: string) => {
  const event = await Event.findById(id);
  if (!event) throw new AppError('Event not found', 404);
  return event;
};

/** Updates an event, allowing partial field changes. */
export const updateEvent = async (id: string, data: Record<string, unknown>) => {
  try {
    const event = await Event.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!event) throw new AppError('Event not found', 404);
    return event;
  } catch (error: any) {
    if (error.code === 11000) throw new AppError('Event code already exists', 409);
    throw error;
  }
};

/** Deletes an event by its MongoDB identifier. */
export const deleteEvent = async (id: string): Promise<void> => {
  const event = await Event.findByIdAndDelete(id);
  if (!event) throw new AppError('Event not found', 404);
};

/** Adds seats to an event using atomic increment. */
export const addSeats = async (id: string, seats: number) => {
  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { seatsAvailable: seats } },
    { new: true }
  );
  if (!event) throw new AppError('Event not found', 404);
  return event;
};
