import jwt from 'jsonwebtoken';

const COOKIE_NAME = process.env.COOKIE_NAME || 'moneyflow_token';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export function signToken(userId, tokenVersion = 0) {
  return jwt.sign({ ver: tokenVersion }, process.env.JWT_SECRET, {
    subject: userId.toString(),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    issuer: 'moneyflow-api',
    audience: 'moneyflow-web',
    algorithm: 'HS256',
  });
}

function cookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  };
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, cookieOptions());
}

export function clearAuthCookie(res) {
  const { maxAge, ...options } = cookieOptions();
  res.clearCookie(COOKIE_NAME, options);
}

export { COOKIE_NAME };
