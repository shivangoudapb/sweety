-- Run once in Neon Console → SQL Editor if you cannot run npm run migrate locally.
-- Then record the migration so node-pg-migrate on Render does not re-apply it.

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique ON users (lower(email));

CREATE TABLE IF NOT EXISTS readings (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date  DATE NOT NULL,
  slot          VARCHAR(20) NOT NULL
                CHECK (slot IN ('morning','after_breakfast','after_lunch','after_dinner')),
  value         INTEGER NOT NULL CHECK (value BETWEEN 40 AND 600),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT readings_user_date_slot_unique UNIQUE (user_id, reading_date, slot)
);

CREATE TABLE IF NOT EXISTS pgmigrations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  run_on TIMESTAMPTZ NOT NULL
);

INSERT INTO pgmigrations (name, run_on)
SELECT '1733570000000_initial-schema', NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM pgmigrations WHERE name = '1733570000000_initial-schema'
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'patient';
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users
  ADD CONSTRAINT users_role_check CHECK (role IN ('patient', 'doctor'));

CREATE TABLE IF NOT EXISTS doctor_patients (
  doctor_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (doctor_id, patient_id),
  CONSTRAINT doctor_patients_patient_unique UNIQUE (patient_id),
  CONSTRAINT doctor_patients_roles_check CHECK (doctor_id <> patient_id)
);

INSERT INTO pgmigrations (name, run_on)
SELECT '1733680000000_doctor-role', NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM pgmigrations WHERE name = '1733680000000_doctor-role'
);