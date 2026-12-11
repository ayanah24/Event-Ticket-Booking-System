import mongoose from 'mongoose';
import { AppError } from './AppError';

export const validateObjectId = (id: string): void => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError('Invalid event id', 400);
};
