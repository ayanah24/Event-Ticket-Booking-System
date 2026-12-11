import request from 'supertest';
import app from '../app';
import { User } from '../models/User';

describe('POST /api/auth/register', () => {
  const validUser = {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'password123',
  };

  it('should return 201 with user object (excluding password)', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(validUser);

    expect(response.status).toBe(201);
    expect(response.body.user).toBeDefined();
    expect(response.body.user.id).toBeDefined();
    expect(response.body.user.name).toBe(validUser.name);
    expect(response.body.user.email).toBe(validUser.email);
    expect(response.body.user.role).toBe('user');
    expect(response.body.user.password).toBeUndefined();
  });

  it('should default role to "user"', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(validUser);

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('user');
  });

  it('should return 409 if email already exists', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const response = await request(app)
      .post('/api/auth/register')
      .send(validUser);

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/exists|already/i);
  });

  describe('Input validation', () => {
    it('should return 400 if name is missing', async () => {
      const { name, ...userWithoutName } = validUser;
      const response = await request(app)
        .post('/api/auth/register')
        .send(userWithoutName);

      expect(response.status).toBe(400);
    });

    it('should return 400 if email is invalid format', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, email: 'invalid-email' });

      expect(response.status).toBe(400);
    });

    it('should return 400 if password is shorter than 8 characters', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, password: 'short' });

      expect(response.status).toBe(400);
    });
  });

  it('should store the password hashed in the database', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(validUser);

    const user = await User.findOne({ email: validUser.email });
    expect(user).toBeDefined();
    expect(user!.password).not.toBe(validUser.password);
    // Rough check that it looks like a bcrypt hash (starts with $2b$ or $2a$)
    expect(user!.password).toMatch(/^\$2[ayb]\$.+/);
  });
});
