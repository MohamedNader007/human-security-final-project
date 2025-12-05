import request from 'supertest';
import express from 'express';
import { env } from '../src/config/env';
import apikeyRoutes from '../src/routes/apikey';
import { errorHandler } from '../src/middleware/errorHandler';

const app = express();
app.use(express.json());
app.use('/apikey', apikeyRoutes);
app.use(errorHandler);

describe('API Key Endpoint', () => {
  const validApiKey = env.API_KEY;

  it('should return 401 when API key is missing', async () => {
    const response = await request(app).get('/apikey/secret');

    expect(response.status).toBe(401);
    expect(response.body.error).toHaveProperty('message');
    expect(response.body.error.message).toContain('API key');
  });

  it('should return 401 when API key is invalid', async () => {
    const response = await request(app)
      .get('/apikey/secret')
      .set('x-api-key', 'invalid-key');

    expect(response.status).toBe(401);
    expect(response.body.error).toHaveProperty('message', 'Invalid API key');
  });

  it('should return 200 when API key is valid', async () => {
    const response = await request(app)
      .get('/apikey/secret')
      .set('x-api-key', validApiKey);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('endpoint', 'apikey');
    expect(response.body).toHaveProperty('message');
    expect(response.body).toHaveProperty('data');
  });
});

