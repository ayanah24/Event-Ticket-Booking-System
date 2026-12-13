import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

const emptyQuerySchema = z.object({});

export const validateEmptyQuery = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    emptyQuerySchema.parse(req.query);
    next();
  } catch (error) {
    next(error);
  }
};
