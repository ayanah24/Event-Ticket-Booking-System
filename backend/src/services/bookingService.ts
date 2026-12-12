import { Event } from '../models/Event';
import { Booking } from '../models/Booking';
import { AppError } from '../utils/AppError';

/**
 * Creates a booking for an event.
 * Uses an atomic operation to reserve seats.
 *
 * @param eventId - The ID of the event to book
 * @param userId - The ID of the user booking the tickets
 * @param tickets - Number of tickets to book
 * @returns The created booking document
 */
export const createBooking = async (eventId: string, userId: string, tickets: number) => {
  const now = new Date();

  // 1. Atomic seat reservation
  const reservedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      dateTime: { $gt: now },
      seatsAvailable: { $gte: tickets },
    },
    { $inc: { seatsAvailable: -tickets } },
    { new: true }
  );

  // 2. If reservation failed, work out why
  if (!reservedEvent) {
    const event = await Event.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }
    if (event.dateTime <= now) {
      throw new AppError('Cannot book tickets for a past event', 400);
    }
    if (event.seatsAvailable < tickets) {
      throw new AppError('Not enough seats available', 400);
    }
    // Generic failure (shouldn't really happen if the above cases are covered)
    throw new AppError('Booking failed', 400);
  }

  // 3. Create the booking with price snapshot
  try {
    const booking = await Booking.create({
      user: userId,
      event: eventId,
      tickets,
      pricePerTicket: reservedEvent.price,
      totalPrice: reservedEvent.price * tickets,
      bookedAt: new Date(),
      status: 'confirmed',
    });
    return booking;
  } catch (error) {
    // 4. Compensation: increment seats back if booking creation fails
    await Event.findByIdAndUpdate(eventId, { $inc: { seatsAvailable: tickets } });
    throw error;
  }
};

/**
 * Retrieves bookings for a specific user, sorted by bookedAt descending,
 * with populated event summary and computed canCancel flag.
 */
export const getUserBookings = async (userId: string) => {
  const bookings = await Booking.find({ user: userId })
    .populate('event', 'eventCode name venue dateTime')
    .sort({ bookedAt: -1 });

  const now = new Date();

  return bookings.map((booking: any) => {
    const bookingObj = booking.toObject();
    const event = bookingObj.event;
    const eventStarted = event && event.dateTime ? new Date(event.dateTime) <= now : true;
    const canCancel = bookingObj.status === 'confirmed' && !eventStarted;

    return {
      ...bookingObj,
      canCancel,
    };
  });
};
