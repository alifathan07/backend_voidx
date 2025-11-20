import request from 'supertest';
import app from '../index.js';

describe('Gallery API (smoke)', () => {
  test('GET /api/gallery returns 200', async () => {
    const res = await request(app).get('/api/gallery').query({ limit: 1 });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
  });
});
