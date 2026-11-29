import 'dotenv/config';
import bcrypt from 'bcrypt';
import connectDB from './config/db.js';
import User from './models/User.js';

const { HOD_NAME, HOD_EMAIL, HOD_PASSWORD } = process.env;
if (!HOD_NAME || !HOD_EMAIL || !HOD_PASSWORD || HOD_PASSWORD.length < 8) {
  throw new Error('Set HOD_NAME, HOD_EMAIL and HOD_PASSWORD (at least 8 characters) in backend/.env before running this command.');
}
await connectDB();
const existing = await User.findOne({ email: HOD_EMAIL.toLowerCase().trim() });
if (existing) throw new Error('That email already has an account. Assign the HOD role in MongoDB or use another email.');
await User.create({ name: HOD_NAME, email: HOD_EMAIL, password: await bcrypt.hash(HOD_PASSWORD, 12), role: 'hod' });
console.log(`Created HOD account for ${HOD_EMAIL}.`);
await User.db.close();
