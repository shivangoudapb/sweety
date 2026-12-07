import * as doctorPortalService from '../services/doctorPortal.service.js';

function sendReport(res, result) {
  const { value, cacheStatus } = result;
  if (cacheStatus && cacheStatus !== 'SKIP') {
    res.setHeader('X-Cache', cacheStatus);
  }
  res.status(200).json({ data: value });
}

export async function listPatients(req, res) {
  const data = await doctorPortalService.listLinkedPatients(req.user.id);
  res.status(200).json({ data });
}

export async function dailyReport(req, res) {
  const result = await doctorPortalService.getPatientDailyReport(
    req.user.id,
    req.params.patientId,
    req.query.date,
  );
  sendReport(res, result);
}

export async function monthToDateReport(req, res) {
  const result = await doctorPortalService.getPatientMonthToDateReport(
    req.user.id,
    req.params.patientId,
    req.query.date,
  );
  sendReport(res, result);
}

export async function monthlyReport(req, res) {
  const result = await doctorPortalService.getPatientMonthlyReport(
    req.user.id,
    req.params.patientId,
    req.query.date,
  );
  sendReport(res, result);
}
