import { z } from 'zod';

const eventCategories = ['concert', 'conference', 'sports', 'theatre'] as const;

const queryDateSchema = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), { message: 'Invalid date format' })
  .transform((value) => new Date(value));

const queryPriceSchema = z.coerce.number().finite('Price must be a number');

export const createEventSchema = z.object({
  eventCode: z.string().min(1, 'Event code is required').transform((val) => val.trim().toUpperCase()),
  name: z.string().min(1, 'Name is required'),
  venue: z.string().min(1, 'Venue is required'),
  category: z.enum(eventCategories, {
    errorMap: () => ({ message: 'Invalid category' }),
  }),
  dateTime: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date format',
  }).refine((val) => new Date(val) > new Date(), {
    message: 'Date and time must be in the future',
  }),
  price: z.number().min(0, 'Price must be greater than or equal to 0'),
  seatsAvailable: z
    .number()
    .int('Seats available must be an integer')
    .min(0, 'Seats available must be greater than or equal to 0'),
});

export const updateEventSchema = z.object({
  eventCode: z.string().min(1).transform((value) => value.trim().toUpperCase()).optional(),
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: z.enum(eventCategories, { errorMap: () => ({ message: 'Invalid category' }) }).optional(),
  dateTime: z.string().refine((value) => !Number.isNaN(Date.parse(value)), { message: 'Invalid date format' })
    .refine((value) => new Date(value) > new Date(), { message: 'Date and time must be in the future' }).optional(),
  price: z.number().min(0).optional(),
  seatsAvailable: z.number().int().min(0).optional(),
}).strict().refine((data) => Object.keys(data).length > 0, { message: 'At least one field is required' });

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.enum(eventCategories, { errorMap: () => ({ message: 'Invalid category' }) }).optional(),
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
