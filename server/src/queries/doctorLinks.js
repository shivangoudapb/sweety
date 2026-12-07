import { getPool } from '../db/pool.js';

export async function findDoctorByEmail(email) {
  const { rows } = await getPool().query(
    `SELECT id, name, email, role FROM users WHERE lower(email) = lower($1)`,
    [email],
  );
  return rows[0] ?? null;
}

export async function getLinkedDoctorForPatient(patientId) {
  const { rows } = await getPool().query(
    `SELECT u.id, u.name, u.email
     FROM doctor_patients dp
     JOIN users u ON u.id = dp.doctor_id
     WHERE dp.patient_id = $1`,
    [patientId],
  );
  return rows[0] ?? null;
}

export async function listPatientsForDoctor(doctorId) {
  const { rows } = await getPool().query(
    `SELECT u.id, u.name
     FROM doctor_patients dp
     JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1
     ORDER BY u.name, u.id`,
    [doctorId],
  );
  return rows;
}

export async function isDoctorLinkedToPatient(doctorId, patientId) {
  const { rows } = await getPool().query(
    `SELECT 1 FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2`,
    [doctorId, patientId],
  );
  return rows.length > 0;
}

export async function setPatientDoctor(patientId, doctorId) {
  await getPool().query(`DELETE FROM doctor_patients WHERE patient_id = $1`, [patientId]);
  await getPool().query(`INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)`, [
    doctorId,
    patientId,
  ]);
}

export async function removePatientDoctor(patientId) {
  const { rowCount } = await getPool().query(`DELETE FROM doctor_patients WHERE patient_id = $1`, [
    patientId,
  ]);
  return rowCount > 0;
}
