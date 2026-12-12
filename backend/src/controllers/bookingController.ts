import { Request, Response } from 'express';
import * as bookingService from '../services/bookingService';
import { asyncHandler } from '../utils/asyncHandler';
import { createBookingSchema } from '../validators/bookingValidator';

/**
 * Handles booking tickets for an event.
 */
export const bookEvent = asyncHandler(async (req: Request, res: Response) => {
  const { id: eventId } = req.params;
  const { tickets } = createBookingSchema.parse(req.body);
  const userId = req.user!.id; // Authenticated user ID

  const booking = await bookingService.createBooking(eventId, userId, tickets);

  res.status(201).json({
    status: 'success',
    booking,
  });
});

/**
 * Retrieves bookings for the authenticated user.
 */
export const getMyBookings = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const bookings = await bookingService.getUserBookings(userId);

  res.status(200).json({
    status: 'success',
    bookings,
  });
});

/**
 * Handles cancelling a booking.
 */
export const cancelBooking = asyncHandler(async (req: Request, res: Response) => {
  const { id: bookingId } = req.params;
  const userId = req.user!.id;

  const booking = await bookingService.cancelBooking(bookingId, userId);

  res.status(200).json({
    status: 'success',
    message: 'Booking cancelled successfully',
    booking,
  });
});
