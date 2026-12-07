import { ROLES } from '../constants/roles.js';
import {
  findDoctorByEmail,
  getLinkedDoctorForPatient,
  removePatientDoctor,
  setPatientDoctor,
} from '../queries/doctorLinks.js';
import { AppError } from '../utils/errors.js';

export async function getMyDoctor(patientId) {
  const doctor = await getLinkedDoctorForPatient(patientId);
  return { doctor };
}

export async function linkMyDoctor(patientId, doctorEmail) {
  const normalized = doctorEmail.trim().toLowerCase();
  if (!normalized) {
    throw new AppError("Please enter your doctor's email.", {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field: 'doctorEmail',
    });
  }

  const doctor = await findDoctorByEmail(normalized);
  if (!doctor || doctor.role !== ROLES.DOCTOR) {
    throw new AppError('No doctor account was found with that email.', {
      statusCode: 404,
      code: 'NOT_FOUND',
      field: 'doctorEmail',
    });
  }

  if (doctor.id === patientId) {
    throw new AppError('You cannot link yourself as your doctor.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field: 'doctorEmail',
    });
  }

  await setPatientDoctor(patientId, doctor.id);
  return {
    doctor: { id: doctor.id, name: doctor.name, email: doctor.email },
  };
}

export async function unlinkMyDoctor(patientId) {
  const removed = await removePatientDoctor(patientId);
  if (!removed) {
    throw new AppError('You have not linked a doctor yet.', {
      statusCode: 404,
      code: 'NOT_FOUND',
    });
  }
}
