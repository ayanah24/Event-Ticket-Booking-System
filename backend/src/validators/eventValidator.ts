import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z.string().min(1, 'Event code is required').transform((val) => val.trim().toUpperCase()),
  name: z.string().min(1, 'Name is required'),
  venue: z.string().min(1, 'Venue is required'),
  category: z.enum(['concert', 'conference', 'sports', 'theatre'], {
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
