import mongoose from 'mongoose';
import Loan from '../models/Loan.js';
import { AppError } from '../utils/appError.js';
import { assertMoney, parseIsoDate } from '../utils/finance.js';

function serialize(loan) {
  const paid = (loan.repayments || []).reduce((sum, item) => sum + item.amount, 0);
  return { ...loan, paid, outstanding: Math.max(0, Number((loan.amount - paid).toFixed(2))) };
}

export async function listLoans(userId) {
  const loans = await Loan.find({ user: userId }).sort({ date: -1, createdAt: -1 }).lean();
  return loans.map(serialize);
}

export async function createLoan(userId, input) {
  const amount = assertMoney(input.amount);
  const loan = await Loan.create({
    user: userId,
    direction: input.direction,
    person: input.person.trim(),
    amount,
    date: parseIsoDate(input.date),
    dueDate: input.dueDate ? parseIsoDate(input.dueDate, 'dueDate') : null,
    note: input.note?.trim() || '',
  });
  return serialize(loan.toObject());
}

export async function addRepayment(userId, loanId, input) {
  if (!mongoose.isValidObjectId(loanId)) throw new AppError('Invalid loan identifier.', 400, 'INVALID_ID');
  const amount = assertMoney(input.amount);
  const loan = await Loan.findOne({ _id: loanId, user: userId });
  if (!loan) throw new AppError('Loan not found.', 404, 'LOAN_NOT_FOUND');
  const paid = loan.repayments.reduce((sum, item) => sum + item.amount, 0);
  const outstanding = Number((loan.amount - paid).toFixed(2));
  if (amount > outstanding) throw new AppError('Repayment cannot exceed the outstanding amount.', 422, 'REPAYMENT_EXCEEDS_BALANCE');
  loan.repayments.push({ amount, date: parseIsoDate(input.date), note: input.note?.trim() || '' });
  const newPaid = paid + amount;
  loan.status = Math.abs(loan.amount - newPaid) < 0.005 ? 'settled' : 'open';
  await loan.save();
  return serialize(loan.toObject());
}

export async function deleteLoan(userId, loanId) {
  if (!mongoose.isValidObjectId(loanId)) throw new AppError('Invalid loan identifier.', 400, 'INVALID_ID');
  const result = await Loan.deleteOne({ _id: loanId, user: userId });
  if (!result.deletedCount) throw new AppError('Loan not found.', 404, 'LOAN_NOT_FOUND');
}

export async function cashFlowTotals(userId) {
  const rows = await Loan.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId) } },
    { $project: { direction: 1, amount: 1, repaid: { $sum: '$repayments.amount' } } },
    { $group: { _id: null, lent: { $sum: { $cond: [{ $eq: ['$direction', 'lent'] }, '$amount', 0] } }, borrowed: { $sum: { $cond: [{ $eq: ['$direction', 'borrowed'] }, '$amount', 0] } }, received: { $sum: { $cond: [{ $eq: ['$direction', 'lent'] }, '$repaid', 0] } }, returned: { $sum: { $cond: [{ $eq: ['$direction', 'borrowed'] }, '$repaid', 0] } } } },
  ]);
  const totals = rows[0] || { lent: 0, borrowed: 0, received: 0, returned: 0 };
  return { ...totals, cashAdjustment: totals.borrowed + totals.received - totals.lent - totals.returned };
}
