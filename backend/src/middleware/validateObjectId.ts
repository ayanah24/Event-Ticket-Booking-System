import { Request, Response, NextFunction } from 'express';
import { validateObjectId as isValidObjectId } from '../utils/validateObjectId';

export const validateObjectId = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    isValidObjectId(req.params.id);
    next();
  } catch (error) {
    next(error);
  }
};
