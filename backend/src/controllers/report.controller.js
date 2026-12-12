import { asyncHandler } from '../utils/asyncHandler.js';
import * as reportService from '../services/report.service.js';

function getTimeZone(req) {
  const timeZone = req.query.timeZone || 'Asia/Dhaka';
  try { new Intl.DateTimeFormat('en-US', { timeZone }); } catch {
    const error = new Error('timeZone must be a valid IANA timezone.');
    error.statusCode = 422;
    error.code = 'INVALID_TIMEZONE';
    throw error;
  }
  return timeZone;
}

export const summary = asyncHandler(async (req, res) => {
  const data = await reportService.financialSummary(req.user._id, getTimeZone(req));
  res.json({ success: true, ...data });
});

export const daily = asyncHandler(async (req, res) => {
  const data = await reportService.dailyReport(req.user._id, req.query.date, getTimeZone(req));
  res.json({ success: true, report: data });
});

export const monthly = asyncHandler(async (req, res) => {
  const data = await reportService.monthlyReport(req.user._id, req.query.year, req.query.month, getTimeZone(req));
  res.json({ success: true, report: data });
});

export const yearly = asyncHandler(async (req, res) => {
  const data = await reportService.yearlyReport(req.user._id, req.query.year, getTimeZone(req));
  res.json({ success: true, report: data });
});
