import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app';
import { User } from '../models/User';
import bcrypt from 'bcrypt';

describe('POST /api/auth/login', () => {
  const userData = {
    name: 'Login User',
    email: 'login@example.com',
    password: 'password123',
  };

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    await User.create({
      ...userData,
      password: hashedPassword,
    });
  });

  it('should return 200 with JWT token and user info (excluding password)', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: userData.email, password: userData.password });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();
    expect(response.body.user).toBeDefined();
    expect(response.body.user.id).toBeDefined();
    expect(response.body.user.email).toBe(userData.email);
    expect(response.body.user.password).toBeUndefined();
  });

  it('should return a JWT payload containing user id and role expiring per JWT_EXPIRES_IN', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: userData.email, password: userData.password });

    expect(response.status).toBe(200);
    const decoded = jwt.decode(response.body.token) as any;
    expect(decoded).toBeDefined();
    expect(decoded.id).toBeDefined();
    expect(decoded.role).toBe('user');
    expect(decoded.exp).toBeDefined();
  });

  it('should return 401 with generic "Invalid credentials" for wrong password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: userData.email, password: 'wrongpassword' });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid credentials');
  });

  it('should return 401 with generic "Invalid credentials" for unknown email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'unknown@example.com', password: 'password123' });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid credentials');
  });

  it('should return 400 for missing email or password', async () => {
    const res1 = await request(app).post('/api/auth/login').send({ email: userData.email });
    expect(res1.status).toBe(400);

    const res2 = await request(app).post('/api/auth/login').send({ password: userData.password });
    expect(res2.status).toBe(400);
  });
});
