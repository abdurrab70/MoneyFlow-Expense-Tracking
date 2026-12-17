import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import Note from '../models/Note.js';
import { AppError } from '../utils/appError.js';
import { assertMoney, parseIsoDate } from '../utils/finance.js';

const allowedFields = ['type', 'amount', 'category', 'description', 'date', 'paymentMethod'];

export async function createUserTransaction(userId, input) {
  const amount = assertMoney(input.amount);
  const date = parseIsoDate(input.date);
  const [transaction] = await Transaction.create([{
    user: userId,
    type: input.type,
    amount,
    category: input.category.trim(),
    description: input.description?.trim() || '',
    date,
    paymentMethod: input.paymentMethod || 'Cash',
  }]);
  return transaction;
}

export async function updateUserTransaction(userId, transactionId, input) {
  const update = {};
  for (const key of allowedFields) {
    if (input[key] === undefined) continue;
    if (key === 'amount') update.amount = assertMoney(input.amount);
    else if (key === 'date') update.date = parseIsoDate(input.date);
    else if (key === 'category') update.category = input.category.trim();
    else if (key === 'description') update.description = input.description.trim();
    else update[key] = input[key];
  }

  const transaction = await Transaction.findOneAndUpdate(
    { _id: transactionId, user: userId, sourceNote: null },
    { $set: update },
    { new: true, runValidators: true },
  );
  if (!transaction) throw new AppError('Transaction not found or managed by a checklist note.', 404, 'TRANSACTION_NOT_FOUND');
  return transaction;
}

export async function deleteUserTransaction(userId, transactionId) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const transaction = await Transaction.findOne({ _id: transactionId, user: userId }).session(session);
      if (!transaction) {
        throw new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND');
      }

      // Deleting a checklist-generated expense from Recent transactions removes
      // its checklist item as well. Deleting the item from the checklist itself
      // still keeps the expense as an independent transaction.
      if (transaction.sourceNote) {
        await Note.deleteOne(
          { _id: transaction.sourceNote, user: userId },
          { session },
        );
      }

      await Transaction.deleteOne(
        { _id: transaction._id, user: userId },
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
}

export async function getUserTransactions(userId, filters) {
  const filter = { user: userId };
  if (filters.type) filter.type = filters.type;
  if (filters.from || filters.to) {
    filter.date = {};
    if (filters.from) filter.date.$gte = parseIsoDate(filters.from, 'from');
    if (filters.to) {
      const to = parseIsoDate(filters.to, 'to');
      to.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = to;
    }
    if (filter.date.$gte && filter.date.$lte && filter.date.$gte > filter.date.$lte) {
      throw new AppError('from must be before or equal to to.', 422, 'INVALID_DATE_RANGE');
    }
  }
  const page = Number(filters.page || 1);
  const limit = Number(filters.limit || 50);
  const [transactions, total] = await Promise.all([
    Transaction.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Transaction.countDocuments(filter),
  ]);
  return { transactions, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export function assertValidTransactionId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Invalid transaction identifier.', 400, 'INVALID_ID');
}
