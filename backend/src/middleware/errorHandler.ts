import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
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
    const message = err.errors.map((e) => e.message).join(', ') || 'Validation error';
    res.status(400).json({
      error: { message },
      message,
      details: err.errors,
    });
    return;
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  res.status(statusCode).json({
    error: { message },
    message,
  });
};
