/**
 * @type {import('node-pg-migrate').MigrationBuilder}
 */
export async function up(pgm) {
  pgm.sql(`
ALTER TABLE users
  ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'patient'
  CHECK (role IN ('patient', 'doctor'));

CREATE TABLE doctor_patients (
  doctor_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (doctor_id, patient_id),
  CONSTRAINT doctor_patients_patient_unique UNIQUE (patient_id),
  CONSTRAINT doctor_patients_roles_check CHECK (
    doctor_id <> patient_id
  )
);
`);
}

/**
 * @type {import('node-pg-migrate').MigrationBuilder}
 */
export async function down(pgm) {
  pgm.dropTable('doctor_patients');
  pgm.sql(`ALTER TABLE users DROP COLUMN role`);
}
