import request from 'supertest';
import express from 'express';
import { env } from '../src/config/env';
import publicRoutes from '../src/routes/public';
import { errorHandler } from '../src/middleware/errorHandler';

const app = express();
app.use(express.json());
app.use('/public', publicRoutes);
app.use(errorHandler);

describe('Public Endpoint', () => {
  it('should return a successful response from /public/hello', async () => {
    const response = await request(app).get('/public/hello');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('endpoint', 'public');
    expect(response.body).toHaveProperty('message', 'Hello from the public endpoint!');
    expect(response.body).toHaveProperty('timestamp');
  });

  it('should not require authentication', async () => {
    const response = await request(app).get('/public/hello');

    expect(response.status).toBe(200);
    expect(response.body.endpoint).toBe('public');
  });
});

