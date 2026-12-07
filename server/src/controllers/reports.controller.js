import * as reportsService from '../services/reports.service.js';

function sendReport(res, result) {
  const { value, cacheStatus } = result;
  if (cacheStatus && cacheStatus !== 'SKIP') {
    res.setHeader('X-Cache', cacheStatus);
  }
  res.status(200).json({ data: value });
}

export async function daily(req, res) {
  const result = await reportsService.getDailyReport(req.user.id, req.query.date);
  sendReport(res, result);
}

export async function monthToDate(req, res) {
  const result = await reportsService.getMonthToDateReport(req.user.id, req.query.date);
  sendReport(res, result);
}

export async function monthly(req, res) {
  const result = await reportsService.getMonthlyReport(req.user.id, req.query.date);
  sendReport(res, result);
}
