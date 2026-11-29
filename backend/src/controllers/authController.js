import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler, clearRefreshCookie, publicUser, setRefreshCookie, signAccess, signRefresh } from '../utils.js';

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const issueSession = async (user, res) => {
  const refresh = signRefresh(user);
  user.refreshTokenHash = hashToken(refresh);
  await user.save();
  setRefreshCookie(res, refresh);
  return { accessToken: signAccess(user), user: publicUser(user) };
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required.' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' });
  if (role && role !== 'student') return res.status(403).json({ message: 'New accounts register as students. Ask an HOD to assign staff roles.' });
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), role: 'student' });
  res.status(201).json(await issueSession(user, res));
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || '').toLowerCase().trim() }).select('+password');
  if (!user || !await bcrypt.compare(password || '', user.password)) return res.status(401).json({ message: 'Email or password is incorrect.' });
  res.json(await issueSession(user, res));
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) return res.status(401).json({ message: 'Refresh session not found.' });
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET); } catch { clearRefreshCookie(res); return res.status(401).json({ message: 'Refresh session expired. Please sign in again.' }); }
  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || hashToken(token) !== user.refreshTokenHash) {
    if (user) { user.refreshTokenHash = undefined; await user.save(); }
    clearRefreshCookie(res);
    return res.status(401).json({ message: 'Refresh session is no longer valid. Please sign in again.' });
  }
  res.json(await issueSession(user, res));
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    try {
      const { sub } = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      const user = await User.findById(sub).select('+refreshTokenHash');
      if (user && user.refreshTokenHash === hashToken(token)) { user.refreshTokenHash = undefined; await user.save(); }
    } catch { /* Expired token is already unusable. */ }
  }
  clearRefreshCookie(res);
  res.json({ message: 'Signed out.' });
});

export const me = (req, res) => res.json({ user: publicUser(req.user) });
