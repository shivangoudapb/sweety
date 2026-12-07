import { isDoctorLinkedToPatient, listPatientsForDoctor } from '../queries/doctorLinks.js';
import * as reportsService from './reports.service.js';
import { AppError } from '../utils/errors.js';

export async function listLinkedPatients(doctorId) {
  const patients = await listPatientsForDoctor(doctorId);
  return { patients };
}

async function assertDoctorPatientLink(doctorId, patientId) {
  const numericId = Number(patientId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new AppError('Not found.', { statusCode: 404, code: 'NOT_FOUND' });
  }
  const linked = await isDoctorLinkedToPatient(doctorId, numericId);
  if (!linked) {
    throw new AppError('Not found.', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return numericId;
}

export async function getPatientDailyReport(doctorId, patientId, date) {
  const id = await assertDoctorPatientLink(doctorId, patientId);
  return reportsService.getDailyReport(id, date);
}

export async function getPatientMonthToDateReport(doctorId, patientId, date) {
  const id = await assertDoctorPatientLink(doctorId, patientId);
  return reportsService.getMonthToDateReport(id, date);
}

export async function getPatientMonthlyReport(doctorId, patientId, date) {
  const id = await assertDoctorPatientLink(doctorId, patientId);
  return reportsService.getMonthlyReport(id, date);
}
