import { User } from '../models/User';
import bcrypt from 'bcrypt';

export const createUser = async (userData: any) => {
  const existingUser = await User.findOne({ email: userData.email.toLowerCase() });
  if (existingUser) {
    throw new Error('Email already exists');
  }

  const hashedPassword = await bcrypt.hash(userData.password, 10);

  const user = await User.create({
    name: userData.name,
    email: userData.email.toLowerCase(),
    password: hashedPassword,
    role: 'user',
  });

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
};
