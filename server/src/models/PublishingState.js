import mongoose from 'mongoose';

const deploymentSchema = new mongoose.Schema({
  publishedVersion: { type: Number, min: 1, default: null },
  status: { type: String, enum: ['pending', 'deploying', 'deployed', 'failed', 'not_configured'], default: 'not_configured' },
  attempts: { type: Number, min: 0, default: 0 },
  verificationAttempts: { type: Number, min: 0, default: 0 },
  lastAttemptAt: { type: Date, default: null },
  nextRetryAt: { type: Date, default: null },
  lastError: { type: String, maxlength: 300, default: '' },
  deployHookAcceptedAt: { type: Date, default: null },
  productionVerifiedAt: { type: Date, default: null },
  deployedVersion: { type: Number, min: 1, default: null },
  claimId: { type: String, default: null, select: false },
  claimExpiresAt: { type: Date, default: null, select: false },
}, { _id: false, minimize: false });

const publishingStateSchema = new mongoose.Schema({
  key: { type: String, enum: ['portfolio'], required: true, unique: true, default: 'portfolio' },
  activeDraftSnapshotId: { type: mongoose.Schema.Types.ObjectId, ref: 'PortfolioSnapshot', default: null },
  activePublishedSnapshotId: { type: mongoose.Schema.Types.ObjectId, ref: 'PortfolioSnapshot', default: null },
  currentVersion: { type: Number, min: 0, default: 0 },
  publishLockToken: { type: String, default: null, select: false },
  publishLockExpiresAt: { type: Date, default: null, select: false },
  deployment: { type: deploymentSchema, default: undefined },
}, { timestamps: true, minimize: false });

publishingStateSchema.statics.ensureSingleton = function ensureSingleton() {
  return this.findOneAndUpdate(
    { key: 'portfolio' },
    { $setOnInsert: { key: 'portfolio', currentVersion: 0 } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
};

export default mongoose.models.PublishingState || mongoose.model('PublishingState', publishingStateSchema);
