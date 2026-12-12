import { z } from 'zod';

export const addSeatsSchema = z.object({
  seats: z
    .number({
      required_error: 'Seats count is required',
      invalid_type_error: 'Seats must be a number',
    })
    .int('Seats must be an integer')
    .positive('Seats must be at least 1'),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
