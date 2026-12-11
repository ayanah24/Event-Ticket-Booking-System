import { Request, Response } from 'express';
import { createEventSchema } from '../validators/eventValidator';
import * as eventService from '../services/eventService';
import { asyncHandler } from '../utils/asyncHandler';

export const createEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const validatedData = createEventSchema.parse(req.body);
  const event = await eventService.createEvent(validatedData);
  res.status(201).json({ event, error: null });
});
