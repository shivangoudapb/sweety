import request from 'supertest';
import app from '../src/app.js';

let counter = 0;

export async function registerUser(overrides = {}) {
  counter += 1;
  const payload = {
    name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'Secret123',
    role: 'patient',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return {
    user: res.body.data.user,
    token: res.body.data.token,
  };
}

export function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

export async function createReading(token, body) {
  return request(app).post('/api/readings').set(authHeader(token)).send(body);
}
