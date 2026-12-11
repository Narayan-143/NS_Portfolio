import mongoose from 'mongoose';

const { Schema } = mongoose;
const assetSchema = new Schema({
  provider: { type: String, enum: ['local', 'cloudinary', 'external'], default: 'local' },
  assetId: { type: String, default: '' },
  secureUrl: { type: String, default: '' },
  resourceType: { type: String, enum: ['image', 'raw', 'video', 'document', 'other'], default: 'other' },
  altText: { type: String, default: '' },
  localPath: { type: String, default: '' },
  format: { type: String, default: '' },
  bytes: { type: Number, min: 0, default: undefined },
}, { _id: false });

const snapshotSchema = new Schema({
  status: { type: String, enum: ['draft', 'published', 'archived'], required: true, index: true },
  version: { type: Number, min: 0, required: true },
  publicationKey: { type: Number, min: 1, default: undefined },
  changeNote: { type: String, maxlength: 500, default: '' },
  content: { type: Schema.Types.Mixed, required: true },
  assets: {
    portrait: { type: assetSchema, default: () => ({}) },
    resume: { type: assetSchema, default: () => ({ resourceType: 'document', localPath: '/resume.pdf' }) },
  },
  createdBy: { type: Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  publishedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  publishedAt: { type: Date, default: null },
  archivedAt: { type: Date, default: null },
  localPortfolioSeededAt: { type: Date, default: null },
  localPortfolioSeedVersion: { type: Number, min: 0, default: 0 },
}, { timestamps: true, minimize: false });

snapshotSchema.index({ status: 1, version: -1 });
snapshotSchema.index({ version: 1, status: 1 }, { unique: true });
snapshotSchema.index({ publicationKey: 1 }, { unique: true, sparse: true });

export default mongoose.models.PortfolioSnapshot || mongoose.model('PortfolioSnapshot', snapshotSchema);
