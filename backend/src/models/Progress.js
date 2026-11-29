import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  topic: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', required: true, index: true },
  revisedAt: { type: Date, default: null },
}, { timestamps: true });
progressSchema.index({ student: 1, topic: 1 }, { unique: true });
export default mongoose.model('Progress', progressSchema);
