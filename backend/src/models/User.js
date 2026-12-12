import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
  password: { type: String, select: false, minlength: 8, maxlength: 72 },
  googleId: { type: String, unique: true, sparse: true, select: false },
  avatar: { type: String, default: '', maxlength: 2048 },
  currency: { type: String, default: 'BDT', enum: ['BDT'] },
  theme: { type: String, default: 'system', enum: ['light', 'dark', 'system'] },
  tokenVersion: { type: Number, default: 0, select: false },
  passwordResetToken: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },
}, { timestamps: true, versionKey: false });


export default mongoose.model('User', userSchema);
