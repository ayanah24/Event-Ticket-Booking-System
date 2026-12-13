import { Request, Response, NextFunction } from 'express';
import { objectIdParamsSchema } from '../validators/objectIdValidator';

export const validateObjectId = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    objectIdParamsSchema.parse(req.params);
    next();
  } catch (error) {
    next(error);
  }
};
