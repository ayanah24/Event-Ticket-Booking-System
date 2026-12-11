import { Event } from '../models/Event';
import { FilterQuery } from 'mongoose';
import { SearchEventsQuery } from '../validators/eventValidator';
import { AppError } from '../utils/AppError';

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

export const listUpcomingEvents = async () =>
  Event.find({ dateTime: { $gt: new Date() } }).sort({ dateTime: 1 });

export const searchUpcomingEvents = async (query: SearchEventsQuery) => {
  const filters: FilterQuery<typeof Event> = { dateTime: { $gt: new Date() } };

  if (query.name) {
    filters.name = { $regex: escapeRegex(query.name), $options: 'i' };
  }

  if (query.venue) {
    filters.venue = { $regex: escapeRegex(query.venue), $options: 'i' };
  }

  if (query.category) {
    filters.category = query.category;
  }

  if (query.startDate || query.endDate) {
    filters.dateTime = {
      $gt: new Date(),
      ...(query.startDate && { $gte: query.startDate }),
      ...(query.endDate && { $lte: query.endDate }),
    };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filters.price = {
      ...(query.minPrice !== undefined && { $gte: query.minPrice }),
      ...(query.maxPrice !== undefined && { $lte: query.maxPrice }),
    };
  }

  return Event.find(filters).sort({ dateTime: 1 });
};
