import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: { message: 'Request entity too large' }, message: 'Request entity too large' });
    return;
  }

  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: { message: 'Invalid JSON body' }, message: 'Invalid JSON body' });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: { message: err.message },
      message: err.message,
    });
    return;
  }

  if (err.code === 11000) {
    const message = 'Duplicate key error';
    res.status(409).json({
      error: { message },
      message,
    });
    return;
  }

  if (err instanceof ZodError) {
    const message = err.issues.map((e) => e.message).join(', ') || 'Validation error';
    res.status(400).json({
      error: { message },
      message,
      details: err.issues,
    });
    return;
  }

  const statusCode = process.env.NODE_ENV === 'production' ? 500 : err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : err.message || 'Internal server error';

  res.status(statusCode).json({
    error: { message },
    message,
  });
};
