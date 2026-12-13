import { z } from 'zod';
import { MAX_TICKETS_PER_BOOKING } from './limits';

export const createBookingSchema = z.object({
  tickets: z
    .number({ error: (issue) => issue.input === undefined ? 'Tickets count is required' : 'Tickets must be a number' })
    .int('Tickets must be an integer')
    .positive('Tickets must be at least 1')
    .max(MAX_TICKETS_PER_BOOKING),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
