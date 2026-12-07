import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { getPool } from '../src/db/pool.js';

const validUser = {
  name: 'Test Patient',
  email: 'patient@example.com',
  password: 'Secret123',
};

describe('Auth', () => {
  it('registers a user and returns token without password_hash', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({
      name: validUser.name,
      email: validUser.email,
    });
    expect(res.body.data.user.id).toEqual(expect.any(Number));
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.password_hash).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('password_hash');
  });

  it('stores a bcrypt hash, not plain text', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const { rows } = await getPool().query(
      'SELECT password_hash FROM users WHERE email = $1',
      [validUser.email],
    );
    expect(rows[0].password_hash).not.toBe(validUser.password);
    expect(rows[0].password_hash).toMatch(/^\$2[ab]\$/);
  });

  it('rejects duplicate email (case-insensitive)', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'PATIENT@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
    expect(res.body.error.field).toBe('email');
  });

  it('rejects invalid register input', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: '', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('logs in with correct credentials', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app).post('/api/auth/login').send({
      email: validUser.email,
      password: validUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.token).toEqual(expect.any(String));
  });

  it('returns generic message on login failure', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const wrongPassword = await request(app).post('/api/auth/login').send({
      email: validUser.email,
      password: 'WrongPassword1',
    });
    const wrongEmail = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: validUser.password,
    });

    expect(wrongPassword.status).toBe(401);
    expect(wrongEmail.status).toBe(401);
    expect(wrongPassword.body.error.message).toBe('Invalid email or password.');
    expect(wrongEmail.body.error.message).toBe('Invalid email or password.');
  });

  it('returns 401 for /auth/me without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns current user for /auth/me with valid token', async () => {
    const register = await request(app).post('/api/auth/register').send(validUser);
    const token = register.body.data.token;

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(JSON.stringify(res.body)).not.toContain('password_hash');
  });
});