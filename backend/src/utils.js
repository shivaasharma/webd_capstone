import jwt from 'jsonwebtoken';

export const signAccess = (user) => jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
export const signRefresh = (user) => jwt.sign({ sub: user.id, type: 'refresh' }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const cookieOptions = () => {
  const secure = process.env.COOKIE_SECURE === 'true';
  return { httpOnly: true, secure, sameSite: secure ? 'none' : 'strict', path: '/api/auth' };
};
export const setRefreshCookie = (res, token) => res.cookie('refreshToken', token, {
  ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000,
});
export const clearRefreshCookie = (res) => res.clearCookie('refreshToken', cookieOptions());
export const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role });
