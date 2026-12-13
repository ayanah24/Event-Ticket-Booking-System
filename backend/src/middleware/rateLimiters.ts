import { rateLimit } from 'express-rate-limit';
import type { Request } from 'express';

const positiveInteger = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const rateLimitsDisabled = (): boolean =>
  process.env.NODE_ENV === 'test' || process.env.RATE_LIMITS_DISABLED?.toLowerCase() === 'true';

export const authRateLimiter = rateLimit({
  windowMs: positiveInteger(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  limit: positiveInteger(process.env.AUTH_RATE_LIMIT_MAX, 10),
  standardHeaders: true,
  legacyHeaders: false,
  skip: rateLimitsDisabled,
});

export const generalApiRateLimiter = rateLimit({
  windowMs: positiveInteger(process.env.API_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  limit: positiveInteger(process.env.API_RATE_LIMIT_MAX, 1_000),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req: Request) => rateLimitsDisabled() || req.path.startsWith('/auth/'),
});
