import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { COOKIE_NAME } from '../utils/token.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/appError.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const cookieToken = req.cookies?.[COOKIE_NAME];
  const header = req.headers.authorization;
  const bearerToken = header?.startsWith('Bearer ') ? header.slice(7).trim() : null;
  const token = cookieToken || bearerToken;

  if (!token) throw new AppError('Please log in to continue.', 401, 'UNAUTHENTICATED');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'], issuer: 'moneyflow-api', audience: 'moneyflow-web',
    });
  } catch {
    throw new AppError('Your session is invalid or has expired. Please log in again.', 401, 'INVALID_SESSION');
  }

  if (!payload.sub) throw new AppError('Invalid authentication token.', 401, 'INVALID_SESSION');
  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user) throw new AppError('This account no longer exists.', 401, 'ACCOUNT_NOT_FOUND');
  if ((payload.ver ?? 0) !== user.tokenVersion) {
    throw new AppError('Your session has been revoked. Please log in again.', 401, 'SESSION_REVOKED');
  }

  req.user = user;
  next();
});

// Public session probe: anonymous visitors receive a normal empty session response.
export const optionalProtect = asyncHandler(async (req, _res, next) => {
  const cookieToken = req.cookies?.[COOKIE_NAME];
  const header = req.headers.authorization;
  const bearerToken = header?.startsWith('Bearer ') ? header.slice(7).trim() : null;
  const token = cookieToken || bearerToken;
  if (!token) { req.user = null; return next(); }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'], issuer: 'moneyflow-api', audience: 'moneyflow-web',
    });
    const user = payload.sub ? await User.findById(payload.sub).select('+tokenVersion') : null;
    req.user = user && (payload.ver ?? 0) === user.tokenVersion ? user : null;
  } catch {
    // Expired or malformed cookies simply represent a signed-out visitor on this public probe.
    req.user = null;
  }
  return next();
});
