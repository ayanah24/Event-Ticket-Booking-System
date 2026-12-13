import { Event } from '../models/Event';
import { Booking } from '../models/Booking';
import { AppError } from '../utils/AppError';

// Error message constants
const ERR_EVENT_NOT_FOUND = 'Event not found';
const ERR_PAST_EVENT = 'Cannot book tickets for a past event';
const ERR_NOT_ENOUGH_SEATS = 'Not enough seats available';
const ERR_BOOKING_FAILED = 'Booking failed';
const ERR_BOOKING_NOT_FOUND = 'Booking not found';
const ERR_FORBIDDEN_CANCEL = 'You do not have permission to cancel this booking';
const ERR_ALREADY_CANCELLED = 'Booking is already cancelled';
const ERR_EVENT_STARTED = 'Cannot cancel booking for an event that has already started';

/**
 * Pure helper to determine if a booking can be cancelled based on its status and event time.
 */
const computeCanCancel = (status: string, eventDateTime?: Date | string): boolean => {
  if (status !== 'confirmed') return false;
  if (!eventDateTime) return false;
  const now = new Date();
  return new Date(eventDateTime) > now;
};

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
    { returnDocument: 'after' }
  );

  // 2. If reservation failed, work out why
  if (!reservedEvent) {
    const event = await Event.findById(eventId);
    if (!event) {
      throw new AppError(ERR_EVENT_NOT_FOUND, 404);
    }
    if (event.dateTime <= now) {
      throw new AppError(ERR_PAST_EVENT, 400);
    }
    if (event.seatsAvailable < tickets) {
      throw new AppError(ERR_NOT_ENOUGH_SEATS, 400);
    }
    throw new AppError(ERR_BOOKING_FAILED, 400);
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
 *
 * @param userId - The ID of the user
 * @returns List of user bookings with canCancel flag
 */
export const getUserBookings = async (userId: string) => {
  const bookings = await Booking.find({ user: userId })
    .populate('event', 'eventCode name venue dateTime')
    .sort({ bookedAt: -1 });

  return bookings.map((booking: any) => {
    const bookingObj = booking.toObject();
    const event = bookingObj.event;
    const canCancel = computeCanCancel(bookingObj.status, event?.dateTime);

    return {
      ...bookingObj,
      canCancel,
    };
  });
};

/**
 * Cancels a booking and restores seats to the event atomically.
 *
 * @param bookingId - The ID of the booking to cancel
 * @param userId - The ID of the user requesting cancellation
 * @returns The cancelled booking document
 */
export const cancelBooking = async (bookingId: string, userId: string) => {
  const now = new Date();

  // 1. Load the booking (404 if not found)
  const booking = await Booking.findById(bookingId).populate('event');
  if (!booking) {
    throw new AppError(ERR_BOOKING_NOT_FOUND, 404);
  }

  // 2. Check ownership (403 if not owner)
  if (booking.user.toString() !== userId) {
    throw new AppError(ERR_FORBIDDEN_CANCEL, 403);
  }

  // 3. Check the event has not started
  const event = booking.event as any;
  if (event && event.dateTime && new Date(event.dateTime) <= now) {
    throw new AppError(ERR_EVENT_STARTED, 400);
  }

  // 4. Flip status atomically using findOneAndUpdate
  const updatedBooking = await Booking.findOneAndUpdate(
    { _id: bookingId, user: userId, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: now },
    { returnDocument: 'after' }
  );

  if (!updatedBooking) {
    throw new AppError(ERR_ALREADY_CANCELLED, 409);
  }

  // 5. Only after that succeeds, $inc event seats by booking.tickets
  await Event.findByIdAndUpdate(booking.event, {
    $inc: { seatsAvailable: booking.tickets },
  });

  return updatedBooking;
};
