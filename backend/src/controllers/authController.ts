import { Request, Response } from 'express';
import { registerSchema, loginSchema } from '../validators/authValidator';
import * as authService from '../services/authService';

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const validatedData = registerSchema.parse(req.body);
    const user = await authService.createUser(validatedData);
    res.status(201).json({ user });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      res.status(400).json({ message: 'Invalid input', details: error.errors });
      return;
    }
    if (error.message === 'Email already exists') {
      res.status(409).json({ message: error.message });
      return;
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const validatedData = loginSchema.parse(req.body);
    const { token, user } = await authService.authenticateUser(validatedData.email, validatedData.password);
    res.status(200).json({ token, user });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      res.status(400).json({ message: 'Invalid input', details: error.errors });
      return;
    }
    if (error.message === 'Invalid credentials') {
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};
