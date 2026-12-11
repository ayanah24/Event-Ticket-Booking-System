import { Event } from '../models/Event';
import { AppError } from '../utils/AppError';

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
