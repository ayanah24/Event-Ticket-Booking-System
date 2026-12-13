import { z } from 'zod';
import { MAX_EVENT_CODE_LENGTH, MAX_EVENT_PRICE, MAX_EVENT_SEATS, MAX_NAME_LENGTH, MAX_VENUE_LENGTH } from './limits';

const eventCategories = ['concert', 'conference', 'sports', 'theatre'] as const;

const queryDateSchema = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), { message: 'Invalid date format' })
  .transform((value) => new Date(value));

const queryPriceSchema = z.coerce.number().finite('Price must be a number');

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(MAX_EVENT_CODE_LENGTH).transform((val) => val.toUpperCase()),
  name: z.string().trim().min(1, 'Name is required').max(MAX_NAME_LENGTH),
  venue: z.string().trim().min(1, 'Venue is required').max(MAX_VENUE_LENGTH),
  category: z.enum(eventCategories, {
    error: 'Invalid category',
  }),
  dateTime: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date format',
  }).refine((val) => new Date(val) > new Date(), {
    message: 'Date and time must be in the future',
  }),
  price: z.number().finite().min(0, 'Price must be greater than or equal to 0').max(MAX_EVENT_PRICE),
  seatsAvailable: z
    .number()
    .int('Seats available must be an integer')
    .min(0, 'Seats available must be greater than or equal to 0')
    .max(MAX_EVENT_SEATS),
});

export const updateEventSchema = z.object({
  eventCode: z.string().trim().min(1).max(MAX_EVENT_CODE_LENGTH).transform((value) => value.toUpperCase()).optional(),
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH).optional(),
  venue: z.string().trim().min(1).max(MAX_VENUE_LENGTH).optional(),
  category: z.enum(eventCategories, { error: 'Invalid category' }).optional(),
  dateTime: z.string().refine((value) => !Number.isNaN(Date.parse(value)), { message: 'Invalid date format' })
    .refine((value) => new Date(value) > new Date(), { message: 'Date and time must be in the future' }).optional(),
  price: z.number().finite().min(0).max(MAX_EVENT_PRICE).optional(),
  seatsAvailable: z.number().int().min(0).max(MAX_EVENT_SEATS).optional(),
}).refine((data) => Object.keys(data).length > 0, { message: 'At least one field is required' });

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).max(MAX_NAME_LENGTH).optional(),
    venue: z.string().trim().min(1).max(MAX_VENUE_LENGTH).optional(),
    category: z.enum(eventCategories, { error: 'Invalid category' }).optional(),
    startDate: queryDateSchema.optional(),
    endDate: queryDateSchema.optional(),
    minPrice: queryPriceSchema.optional(),
    maxPrice: queryPriceSchema.optional(),
  })
  .superRefine((query, context) => {
    if (query.minPrice !== undefined && query.maxPrice !== undefined && query.minPrice > query.maxPrice) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'Minimum price cannot exceed maximum price',
      });
    }

    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startDate'],
        message: 'Start date cannot be after end date',
      });
    }
  });

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
