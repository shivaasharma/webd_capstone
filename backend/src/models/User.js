import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true, match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'] },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'teacher', 'hod'], default: 'student' },
  refreshTokenHash: { type: String, select: false },
}, { timestamps: true });

export default mongoose.model('User', userSchema);
