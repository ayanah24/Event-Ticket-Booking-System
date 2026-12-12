import { z } from 'zod';

export const createBookingSchema = z.object({
  tickets: z
    .number({
      required_error: 'Tickets count is required',
      invalid_type_error: 'Tickets must be a number',
    })
    .int('Tickets must be an integer')
    .positive('Tickets must be at least 1'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
