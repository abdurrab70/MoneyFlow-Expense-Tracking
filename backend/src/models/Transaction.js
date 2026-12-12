import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['income', 'expense'], required: true },
  // Amounts are stored in BDT with at most 2 decimal places.
  amount: { type: Number, required: true, min: 0.01, max: 999999999999 },
  category: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 240, default: '' },
  date: { type: Date, required: true, index: true },
  paymentMethod: { type: String, enum: ['Cash', 'Bank', 'Card', 'Mobile Banking', 'Other'], default: 'Cash' },
  // Set only by the checklist service. Client requests cannot set this field.
  sourceNote: { type: mongoose.Schema.Types.ObjectId, ref: 'Note', default: null },
}, { timestamps: true, versionKey: false });

transactionSchema.index({ user: 1, date: -1, createdAt: -1 });
// One checklist note can own at most one generated transaction.
transactionSchema.index({ sourceNote: 1 }, { unique: true, partialFilterExpression: { sourceNote: { $type: 'objectId' } } });

export default mongoose.model('Transaction', transactionSchema);
