import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app';
import { User } from '../models/User';
import { signToken } from '../utils/jwt';

describe('Auth Middleware', () => {
  let regularUser: any;
  let adminUser: any;
  let regularToken: string;
  let adminToken: string;

  beforeEach(async () => {
    regularUser = await User.create({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'password123',
      role: 'user',
    });

    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'password123',
      role: 'admin',
    });

    regularToken = signToken({ id: regularUser._id.toString(), role: regularUser.role });
    adminToken = signToken({ id: adminUser._id.toString(), role: adminUser.role });
  });

  describe('authenticate middleware', () => {
    it('should return 401 when Authorization header is missing', async () => {
      const response = await request(app).get('/api/test/protected');
      expect(response.status).toBe(401);
    });

    it('should return 401 when Authorization header is malformed', async () => {
      const response = await request(app)
        .get('/api/test/protected')
        .set('Authorization', 'InvalidFormatToken');
      expect(response.status).toBe(401);
    });

    it('should return 401 when token is invalid', async () => {
      const response = await request(app)
        .get('/api/test/protected')
        .set('Authorization', 'Bearer invalidtoken123');
      expect(response.status).toBe(401);
    });

    it('should return 401 when token is expired', async () => {
      const expiredToken = jwt.sign(
        { id: regularUser._id.toString(), role: regularUser.role },
        process.env.JWT_SECRET || 'supersecretkeychangeinproduction',
        { expiresIn: '-1s' }
      );

      const response = await request(app)
        .get('/api/test/protected')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(response.status).toBe(401);
    });

    it('should return 401 when the user no longer exists in DB', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();
      const token = signToken({ id: nonExistentId, role: 'user' });

      const response = await request(app)
        .get('/api/test/protected')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(401);
    });

    it('should pass and attach req.user when token is valid', async () => {
      const response = await request(app)
        .get('/api/test/protected')
        .set('Authorization', `Bearer ${regularToken}`);
      expect(response.status).toBe(200);
      expect(response.body.user).toBeDefined();
      expect(response.body.user._id).toBe(regularUser._id.toString());
      expect(response.body.user.role).toBe('user');
    });
  });

  describe('requireAdmin middleware', () => {
    it('should return 401 if request is not authenticated', async () => {
      const response = await request(app).get('/api/test/admin-only');
      expect(response.status).toBe(401);
    });

    it('should return 403 for a normal user', async () => {
      const response = await request(app)
        .get('/api/test/admin-only')
        .set('Authorization', `Bearer ${regularToken}`);
      expect(response.status).toBe(403);
    });

    it('should pass for an admin user', async () => {
      const response = await request(app)
        .get('/api/test/admin-only')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Admin Success');
    });
  });
});
