import jwt from 'jsonwebtoken';
import { randomBytes } from 'crypto';

let JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  if (process.env.NODE_ENV === 'test') {
    JWT_SECRET = randomBytes(32).toString('hex');
    process.env.JWT_SECRET = JWT_SECRET;
  } else {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }
}

export const signToken = (payload: { id: string; role: string }): string => {
  return jwt.sign(payload, JWT_SECRET, { algorithm: 'HS256', expiresIn: JWT_EXPIRES_IN as any });
};

export const verifyToken = (token: string): any => {
  return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
};
