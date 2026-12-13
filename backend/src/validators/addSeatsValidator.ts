import { z } from 'zod';
import { MAX_EVENT_SEATS } from './limits';

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: (issue) => issue.input === undefined ? 'Seats count is required' : 'Seats must be a number' })
    .int('Seats must be an integer')
    .positive('Seats must be at least 1')
    .max(MAX_EVENT_SEATS),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
