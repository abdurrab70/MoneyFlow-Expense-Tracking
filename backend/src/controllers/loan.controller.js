import { asyncHandler } from '../utils/asyncHandler.js';
import * as loanService from '../services/loan.service.js';

export const listLoans = asyncHandler(async (req, res) => res.json({ success: true, loans: await loanService.listLoans(req.user._id) }));
export const createLoan = asyncHandler(async (req, res) => res.status(201).json({ success: true, loan: await loanService.createLoan(req.user._id, req.body) }));
export const addRepayment = asyncHandler(async (req, res) => res.json({ success: true, loan: await loanService.addRepayment(req.user._id, req.params.id, req.body) }));
export const deleteLoan = asyncHandler(async (req, res) => { await loanService.deleteLoan(req.user._id, req.params.id); res.json({ success: true, message: 'Loan deleted.' }); });
