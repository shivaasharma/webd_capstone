import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema({
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
  topic: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', default: null, index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  url: { type: String, required: true, trim: true, maxlength: 500 },
  excerpt: { type: String, trim: true, maxlength: 600, default: '' },
  source: { type: String, enum: ['Wikibooks'], default: 'Wikibooks' },
  externalId: { type: Number, required: true },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

resourceSchema.index({ subject: 1, url: 1 }, { unique: true });
export default mongoose.model('Resource', resourceSchema);
