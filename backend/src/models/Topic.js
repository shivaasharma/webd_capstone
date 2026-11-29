import mongoose from 'mongoose';

const topicSchema = new mongoose.Schema({
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
  unit: { type: String, required: true, trim: true, maxlength: 80 },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  plannedDate: { type: Date, required: true },
  coveredAt: { type: Date, default: null },
  coveredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  order: { type: Number, default: 0 },
}, { timestamps: true });
topicSchema.index({ subject: 1, unit: 1, order: 1 });
export default mongoose.model('Topic', topicSchema);
