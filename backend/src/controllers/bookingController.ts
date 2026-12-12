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
