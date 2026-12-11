import { FilterQuery } from 'mongoose';
import { Event } from '../models/Event';
import { SearchEventsQuery } from '../validators/eventValidator';

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const buildEventSearchFilter = (query: SearchEventsQuery): FilterQuery<typeof Event> => {
  const filter: FilterQuery<typeof Event> = { dateTime: { $gt: new Date() } };
  if (query.name) filter.name = { $regex: escapeRegex(query.name), $options: 'i' };
  if (query.venue) filter.venue = { $regex: escapeRegex(query.venue), $options: 'i' };
  if (query.category) filter.category = query.category;
  if (query.startDate || query.endDate) filter.dateTime = {
    $gt: new Date(),
    ...(query.startDate && { $gte: query.startDate }),
    ...(query.endDate && { $lte: query.endDate }),
  };
  if (query.minPrice !== undefined || query.maxPrice !== undefined) filter.price = {
    ...(query.minPrice !== undefined && { $gte: query.minPrice }),
    ...(query.maxPrice !== undefined && { $lte: query.maxPrice }),
  };
  return filter;
};
