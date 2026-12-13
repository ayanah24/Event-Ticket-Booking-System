import { z } from 'zod';
import { MAX_EMAIL_LENGTH, MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH } from './limits';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(MAX_NAME_LENGTH),
  email: z.string().trim().max(MAX_EMAIL_LENGTH).email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters long').max(MAX_PASSWORD_LENGTH),
});

export const loginSchema = z.object({
  email: z.string().trim().max(MAX_EMAIL_LENGTH).email('Invalid email format'),
  password: z.string().min(1, 'Password is required').max(MAX_PASSWORD_LENGTH),
});
