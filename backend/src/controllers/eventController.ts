import { Request, Response } from 'express';
import { createEventSchema, searchEventsQuerySchema, updateEventSchema } from '../validators/eventValidator';
import { addSeatsSchema } from '../validators/addSeatsValidator';
import * as eventService from '../services/eventService';
import { asyncHandler } from '../utils/asyncHandler';

export const createEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const validatedData = createEventSchema.parse(req.body);
  const event = await eventService.createEvent(validatedData);
  res.status(201).json({ event, error: null });
});

export const listEvents = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const events = await eventService.listUpcomingEvents();
  res.status(200).json({ events, error: null });
});

export const getEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const event = await eventService.getEventById(req.params.id);
  res.status(200).json({ event, error: null });
});

export const searchEvents = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const query = searchEventsQuerySchema.parse(req.query);
  const events = await eventService.searchUpcomingEvents(query);
  res.status(200).json({ events, error: null });
});

export const updateEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const data = updateEventSchema.parse(req.body);
  const event = await eventService.updateEvent(req.params.id, data);
  res.status(200).json({ event, error: null });
});

export const addSeats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { seats } = addSeatsSchema.parse(req.body);
  const event = await eventService.addSeats(req.params.id, seats);
  res.status(200).json({ event, error: null });
});

export const deleteEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await eventService.deleteEvent(req.params.id);
  res.status(204).send();
});
