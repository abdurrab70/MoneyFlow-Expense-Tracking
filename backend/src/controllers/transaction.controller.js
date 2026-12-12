import { asyncHandler } from '../utils/asyncHandler.js';
import * as transactionService from '../services/transaction.service.js';

export const listTransactions = asyncHandler(async (req, res) => {
  const result = await transactionService.getUserTransactions(req.user._id, req.query);
  res.json({ success: true, ...result });
});

export const createTransaction = asyncHandler(async (req, res) => {
  const transaction = await transactionService.createUserTransaction(req.user._id, req.body);
  res.status(201).json({ success: true, transaction });
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const transaction = await transactionService.updateUserTransaction(req.user._id, req.params.id, req.body);
  res.json({ success: true, transaction });
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  await transactionService.deleteUserTransaction(req.user._id, req.params.id);
  res.json({ success: true, message: 'Transaction deleted.' });
});
