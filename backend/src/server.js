import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

const port = process.env.PORT || 5000;
for (const key of ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
  if (!process.env[key] || process.env[key].startsWith('replace-with')) throw new Error(`${key} must be configured in backend/.env`);
}
try {
  await connectDB();
  app.listen(port, () => console.log(`SyllabusTrack API listening on port ${port}`));
} catch (error) {
  console.error('Could not start server:', error.message);
  process.exit(1);
}
