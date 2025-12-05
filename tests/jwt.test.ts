import request from 'supertest';
import express from 'express';
import { env } from '../src/config/env';
import jwtRoutes from '../src/routes/jwt';
import { errorHandler } from '../src/middleware/errorHandler';

const app = express();
app.use(express.json());
app.use('/jwt', jwtRoutes);
app.use(errorHandler);

describe('JWT Endpoint', () => {
  let authToken: string;

  describe('POST /jwt/login', () => {
    it('should return 400 when username is missing', async () => {
      const response = await request(app).post('/jwt/login').send({
        password: 'password123',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.message).toContain('required');
    });

    it('should return 400 when password is missing', async () => {
      const response = await request(app).post('/jwt/login').send({
        username: 'admin',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.message).toContain('required');
    });

    it('should return 401 when credentials are invalid', async () => {
      const response = await request(app).post('/jwt/login').send({
        username: 'admin',
        password: 'wrongpassword',
      });

      expect(response.status).toBe(401);
      expect(response.body.error.message).toContain('Invalid');
    });

    it('should return 200 and JWT token when credentials are valid', async () => {
      const response = await request(app).post('/jwt/login').send({
        username: 'admin',
        password: 'password123',
      });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user).toHaveProperty('username', 'admin');

      authToken = response.body.token;
    });
  });

  describe('GET /jwt/profile', () => {
    it('should return 401 when token is missing', async () => {
      const response = await request(app).get('/jwt/profile');

      expect(response.status).toBe(401);
      expect(response.body.error.message).toContain('Authorization');
    });

    it('should return 401 when token is invalid', async () => {
      const response = await request(app)
        .get('/jwt/profile')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.error.message).toContain('Invalid');
    });

    it('should return 200 and user profile when token is valid', async () => {
      // First login to get a token
      const loginResponse = await request(app).post('/jwt/login').send({
        username: 'admin',
        password: 'password123',
      });

      const token = loginResponse.body.token;

      const response = await request(app)
        .get('/jwt/profile')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('endpoint', 'jwt');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user).toHaveProperty('username', 'admin');
      expect(response.body.user).toHaveProperty('role');
    });
  });
});

