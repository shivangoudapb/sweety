export const ROLES = {
  PATIENT: 'patient',
  DOCTOR: 'doctor',
};

export function isDoctor(role) {
  return role === ROLES.DOCTOR;
}

export function isPatient(role) {
  return role === ROLES.PATIENT;
}
