import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 300, default: '' },
  cost: { type: Number, min: 0, max: 999999999999, default: 0 },
  isCompleted: { type: Boolean, default: false },
  linkedTransaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
  completedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });

noteSchema.index({ user: 1, isCompleted: 1, createdAt: -1 });
export default mongoose.model('Note', noteSchema);
