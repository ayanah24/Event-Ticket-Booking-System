import { User } from '../models/User';
import bcrypt from 'bcrypt';
import * as jwtUtils from '../utils/jwt';
import { AppError } from '../utils/AppError';

// A fixed cost hash keeps unknown-email login attempts close in cost to password checks.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('not-a-real-user-password', 10);

/**
 * Creates a new user in the database.
 * Hashes the user password using bcrypt.
 *
 * @param userData - User creation attributes (name, email, password)
 * @returns Sanitized user object without password
 * @throws AppError 409 if the email already exists
 */
export const createUser = async (userData: any) => {
  const existingUser = await User.findOne({ email: userData.email.toLowerCase() });
  if (existingUser) {
    throw new AppError('Email already exists', 409);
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

/**
 * Authenticates a user with email and password.
 *
 * @param email - User's email
 * @param password - Plaintext password to compare
 * @returns Token and sanitized user info
 * @throws AppError 401 if credentials do not match
 */
export const authenticateUser = async (email: string, password: string) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    throw new AppError('Invalid credentials', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid credentials', 401);
  }

  const token = jwtUtils.signToken({ id: user._id.toString(), role: user.role });

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

/**
 * Gets user details by ID.
 *
 * @param userId - User ID
 * @returns Sanitized user object
 * @throws AppError 404 if user not found
 */
export const getUserById = async (userId: string) => {
  const user = await User.findById(userId).select('-password');
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
};
