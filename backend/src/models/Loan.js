import mongoose from 'mongoose';

const repaymentSchema = new mongoose.Schema({
  amount: { type: Number, required: true, min: 0.01, max: 999999999999 },
  date: { type: Date, required: true },
  note: { type: String, trim: true, maxlength: 240, default: '' },
}, { timestamps: true, versionKey: false });

const loanSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  direction: { type: String, enum: ['lent', 'borrowed'], required: true },
  person: { type: String, trim: true, required: true, minlength: 1, maxlength: 100 },
  amount: { type: Number, required: true, min: 0.01, max: 999999999999 },
  date: { type: Date, required: true, index: true },
  dueDate: { type: Date, default: null },
  note: { type: String, trim: true, maxlength: 300, default: '' },
  repayments: { type: [repaymentSchema], default: [] },
  status: { type: String, enum: ['open', 'settled'], default: 'open' },
}, { timestamps: true, versionKey: false });

loanSchema.index({ user: 1, direction: 1, date: -1 });
export default mongoose.model('Loan', loanSchema);
