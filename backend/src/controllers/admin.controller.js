import crypto from 'node:crypto';
import { AppError } from '../utils/appError.js';
import { toSafeUser } from '../utils/safeUser.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Note from '../models/Note.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const overview = asyncHandler(async (_req, res) => {
  const [users, transactions, notes, totals, recentUsers] = await Promise.all([
    User.countDocuments(), Transaction.countDocuments(), Note.countDocuments(),
    Transaction.aggregate([{ $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    User.find().select('name email role createdAt').sort({ createdAt: -1 }).limit(12).lean(),
  ]);
  res.json({ success: true, stats: { users, transactions, notes, totals }, recentUsers });
});

export const bootstrapAdmin = asyncHandler(async (req, res) => {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredSecret = process.env.ADMIN_BOOTSTRAP_SECRET || '';
  const suppliedSecret = req.body?.secret || '';
  if (!configuredEmail || !configuredSecret || req.user.email.toLowerCase() !== configuredEmail) {
    throw new AppError('Admin bootstrap is not available for this account.', 403, 'FORBIDDEN');
  }
  const expected = Buffer.from(configuredSecret);
  const supplied = Buffer.from(suppliedSecret);
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
    throw new AppError('Invalid admin bootstrap secret.', 403, 'FORBIDDEN');
  }
  req.user.role = 'admin';
  await req.user.save();
  res.json({ success: true, user: toSafeUser(req.user), message: 'Administrator access enabled.' });
});
