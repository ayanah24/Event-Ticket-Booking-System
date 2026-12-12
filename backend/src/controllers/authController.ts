import { Request, Response } from 'express';
import { registerSchema, loginSchema } from '../validators/authValidator';
import * as authService from '../services/authService';
import { asyncHandler } from '../utils/asyncHandler';

export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const validatedData = registerSchema.parse(req.body);
  const user = await authService.createUser(validatedData);
  res.status(201).json({ user, error: null });
});

export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const validatedData = loginSchema.parse(req.body);
  const { token, user } = await authService.authenticateUser(validatedData.email, validatedData.password);
  res.status(200).json({ token, user, error: null });
});

export const getMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const user = await authService.getUserById(userId);
  res.status(200).json({ user, error: null });
});
