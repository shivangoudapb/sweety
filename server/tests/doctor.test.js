import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { setTodayForTests } from '../src/utils/dates.js';
import { authHeader, createReading, registerUser } from './helpers.js';

const DAY = '2026-09-12';

async function registerDoctor(overrides = {}) {
  return registerUser({ role: 'doctor', name: 'Dr Test', ...overrides });
}

async function linkDoctor(patientToken, doctorEmail) {
  return request(app).put('/api/me/doctor').set(authHeader(patientToken)).send({ doctorEmail });
}

describe('Doctor role', () => {
  it('lets a doctor view a linked patient report', async () => {
    setTodayForTests(DAY);
    const doctor = await registerDoctor();
    const patient = await registerUser();

    await linkDoctor(patient.token, doctor.user.email);
    await createReading(patient.token, { date: DAY, slot: 'morning', value: 99 });

    const res = await request(app)
      .get(`/api/doctor/patients/${patient.user.id}/reports/daily?date=${DAY}`)
      .set(authHeader(doctor.token));

    expect(res.status).toBe(200);
    expect(res.body.data.stats.count).toBe(1);
  });

  it('returns 404 for an unlinked patient', async () => {
    setTodayForTests(DAY);
    const doctor = await registerDoctor();
    const patient = await registerUser();

    const res = await request(app)
      .get(`/api/doctor/patients/${patient.user.id}/reports/daily?date=${DAY}`)
      .set(authHeader(doctor.token));

    expect(res.status).toBe(404);
  });

  it('forbids patients from doctor routes', async () => {
    const patient = await registerUser();
    const res = await request(app).get('/api/doctor/patients').set(authHeader(patient.token));
    expect(res.status).toBe(403);
  });

  it('forbids doctors from creating readings', async () => {
    const doctor = await registerDoctor();
    const res = await request(app)
      .post('/api/readings')
      .set(authHeader(doctor.token))
      .send({ date: DAY, slot: 'morning', value: 100 });
    expect(res.status).toBe(403);
  });

  it('removes doctor access after revoke', async () => {
    setTodayForTests(DAY);
    const doctor = await registerDoctor();
    const patient = await registerUser();
    await linkDoctor(patient.token, doctor.user.email);

    const ok = await request(app)
      .get(`/api/doctor/patients/${patient.user.id}/reports/daily?date=${DAY}`)
      .set(authHeader(doctor.token));
    expect(ok.status).toBe(200);

    await request(app).delete('/api/me/doctor').set(authHeader(patient.token));

    const denied = await request(app)
      .get(`/api/doctor/patients/${patient.user.id}/reports/daily?date=${DAY}`)
      .set(authHeader(doctor.token));
    expect(denied.status).toBe(404);
  });

  it('registers with a fixed role and does not expose role escalation', async () => {
    const patient = await registerUser();
    expect(patient.user.role).toBe('patient');

    const doctor = await registerDoctor();
    expect(doctor.user.role).toBe('doctor');

    const me = await request(app).get('/api/auth/me').set(authHeader(patient.token));
    expect(me.body.data.user.role).toBe('patient');
  });
});
