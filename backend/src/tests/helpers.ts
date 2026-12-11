import { User } from '../models/User';
import { signToken } from '../utils/jwt';

export const createUserAndToken = async (role: 'user' | 'admin' = 'user') => {
  const user = await User.create({
    name: 'Test User',
    email: `test-${role}-${Date.now()}@example.com`,
    password: 'password123',
    role,
  });
  return { user, token: signToken({ id: user._id.toString(), role: user.role }) };
};

export const buildEventPayload = (overrides = {}) => ({
  eventCode: 'EVT001',
  name: 'Concert Test',
  venue: 'Main Hall',
  category: 'concert',
  dateTime: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
  price: 100,
  seatsAvailable: 50,
  ...overrides,
});
