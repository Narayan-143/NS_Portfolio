import mongoose from 'mongoose';

const adminUserSchema = new mongoose.Schema({
  loginIdentifier: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  isActive: { type: Boolean, default: true, index: true },
  lastLoginAt: { type: Date, default: null },
  passwordChangedAt: { type: Date, default: Date.now },
  failedLoginCount: { type: Number, default: 0, min: 0, select: false },
}, { timestamps: true });

export default mongoose.models.AdminUser || mongoose.model('AdminUser', adminUserSchema);
