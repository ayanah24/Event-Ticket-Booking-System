import { User } from '../models/User';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.error('ADMIN_EMAIL or ADMIN_PASSWORD not set in environment variables');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/event-ticket-booking');

  try {
    const existingAdmin = await User.findOne({ email });
    if (existingAdmin) {
      console.log('Admin user already exists, skipping.');
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({
      name: 'Admin User',
      email,
      password: hashedPassword,
      role: 'admin',
    });

    console.log('Admin user seeded successfully');
  } catch (error) {
    console.error('Error seeding admin:', error);
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin();
