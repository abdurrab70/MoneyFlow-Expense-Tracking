import Transaction from '../models/Transaction.js';
import { AppError } from '../utils/appError.js';
import { cashFlowTotals } from './loan.service.js';

const DEFAULT_TIME_ZONE = 'Asia/Dhaka';
const formatterCache = new Map();

function getFormatter(timeZone) {
  if (!formatterCache.has(timeZone)) {
    formatterCache.set(timeZone, new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
    }));
  }
  return formatterCache.get(timeZone);
}

function dateParts(date, timeZone) {
  const parts = Object.fromEntries(getFormatter(timeZone).formatToParts(date).map((part) => [part.type, part.value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), hour: Number(parts.hour) };
}

// Convert a wall-clock date in the requested timezone to a UTC instant.
function zonedDate(year, month, day, timeZone = DEFAULT_TIME_ZONE) {
  const target = Date.UTC(year, month - 1, day);
  let guess = target;
  for (let i = 0; i < 2; i += 1) {
    const parts = dateParts(new Date(guess), timeZone);
    const represented = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour);
    guess += target - represented;
  }
  return new Date(guess);
}

function validateYearMonth(year, month) {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new AppError('year must be between 2000 and 2100.', 422, 'INVALID_REPORT_PERIOD');
  if (month !== undefined && (!Number.isInteger(month) || month < 1 || month > 12)) throw new AppError('month must be between 1 and 12.', 422, 'INVALID_REPORT_PERIOD');
}

function totalsFromRows(rows) {
  return rows.reduce((result, row) => {
    result[row._id.type] += row.total;
    return result;
  }, { income: 0, expense: 0 });
}

async function aggregateTotals(userId, start, end) {
  const rows = await Transaction.aggregate([
    { $match: { user: userId, date: { $gte: start, $lt: end } } },
    { $group: { _id: { type: '$type' }, total: { $sum: '$amount' } } },
  ]);
  return totalsFromRows(rows);
}

export async function dailyReport(userId, dateString, timeZone = DEFAULT_TIME_ZONE) {
  const date = dateString || new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new AppError('date must use YYYY-MM-DD format.', 422, 'INVALID_REPORT_PERIOD');
  const [year, month, day] = date.split('-').map(Number);
  validateYearMonth(year, month);
  const calendarCheck = new Date(Date.UTC(year, month - 1, day));
  if (calendarCheck.getUTCFullYear() !== year || calendarCheck.getUTCMonth() + 1 !== month || calendarCheck.getUTCDate() !== day) {
    throw new AppError('date is not a real calendar date.', 422, 'INVALID_REPORT_PERIOD');
  }
  const start = zonedDate(year, month, day, timeZone);
  const end = zonedDate(year, month, day + 1, timeZone);
  const [totals, transactions] = await Promise.all([
    aggregateTotals(userId, start, end),
    Transaction.find({ user: userId, date: { $gte: start, $lt: end } }).sort({ date: -1 }).lean(),
  ]);
  return { date, ...totals, balance: totals.income - totals.expense, transactions };
}

export async function monthlyReport(userId, yearValue, monthValue, timeZone = DEFAULT_TIME_ZONE) {
  const current = dateParts(new Date(), timeZone);
  const year = yearValue === undefined ? current.year : Number(yearValue);
  const month = monthValue === undefined ? current.month : Number(monthValue);
  validateYearMonth(year, month);
  const start = zonedDate(year, month, 1, timeZone);
  const end = zonedDate(year, month + 1, 1, timeZone);
  const [totals, dailyRows, transactions] = await Promise.all([
    aggregateTotals(userId, start, end),
    Transaction.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: { date: { $dateToString: { format: '%Y-%m-%d', date: '$date', timezone: timeZone } }, type: '$type' }, total: { $sum: '$amount' } } },
    ]),
    Transaction.find({ user: userId, date: { $gte: start, $lt: end } })
      .populate('sourceNote', 'title')
      .sort({ date: -1, createdAt: -1 })
      .lean(),
  ]);
  const daily = {};
  for (const row of dailyRows) {
    const day = Number(row._id.date.slice(-2));
    daily[day] ??= { income: 0, expense: 0 };
    daily[day][row._id.type] = row.total;
  }
  return { year, month, ...totals, balance: totals.income - totals.expense, daily, transactions };
}

export async function yearlyReport(userId, yearValue, timeZone = DEFAULT_TIME_ZONE) {
  const current = dateParts(new Date(), timeZone);
  const year = yearValue === undefined ? current.year : Number(yearValue);
  validateYearMonth(year);
  const start = zonedDate(year, 1, 1, timeZone);
  const end = zonedDate(year + 1, 1, 1, timeZone);
  const [totals, monthlyRows] = await Promise.all([
    aggregateTotals(userId, start, end),
    Transaction.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: { month: { $month: { date: '$date', timezone: timeZone } }, type: '$type' }, total: { $sum: '$amount' } } },
    ]),
  ]);
  const monthly = {};
  for (const row of monthlyRows) {
    monthly[row._id.month] ??= { income: 0, expense: 0 };
    monthly[row._id.month][row._id.type] = row.total;
  }
  return { year, ...totals, balance: totals.income - totals.expense, monthly };
}

export async function financialSummary(userId, timeZone = DEFAULT_TIME_ZONE) {
  const current = dateParts(new Date(), timeZone);
  const [allTimeRows, month, year] = await Promise.all([
    Transaction.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    monthlyReport(userId, current.year, current.month, timeZone),
    yearlyReport(userId, current.year, timeZone),
  ]);
  const allTime = { income: 0, expense: 0 };
  for (const row of allTimeRows) allTime[row._id] = row.total;
  const loans = await cashFlowTotals(userId);
  return { balance: allTime.income - allTime.expense + loans.cashAdjustment, transactionBalance: allTime.income - allTime.expense, allTime, month, year, loans };
}
