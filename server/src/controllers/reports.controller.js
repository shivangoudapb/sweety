import * as reportsService from '../services/reports.service.js';

export async function daily(req, res) {
  const data = await reportsService.getDailyReport(req.user.id, req.query.date);
  res.status(200).json({ data });
}

export async function monthToDate(req, res) {
  const data = await reportsService.getMonthToDateReport(req.user.id, req.query.date);
  res.status(200).json({ data });
}

export async function monthly(req, res) {
  const data = await reportsService.getMonthlyReport(req.user.id, req.query.date);
  res.status(200).json({ data });
}
