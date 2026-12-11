import { createHmac, timingSafeEqual } from 'node:crypto';
import { ApiError, asyncHandler } from '../utils/http.js';

export const SESSION_COOKIE = 'portfolio_admin_session';
export const CSRF_COOKIE = 'portfolio_csrf';
export const hashToken = (token, secret) => createHmac('sha256', secret).update(token).digest('hex');

export function createAuthenticationMiddleware({ AdminSession, AdminUser, config }) {
  return asyncHandler(async (req, res, next) => {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token) throw new ApiError(401, 'AUTH_REQUIRED', 'Authentication is required.');
    const session = await AdminSession.findOne({ tokenHash: hashToken(token, config.sessionSecret), expiresAt: { $gt: new Date() } });
    if (!session) throw new ApiError(401, 'SESSION_INVALID', 'Your session is invalid or expired.');
    const user = await AdminUser.findOne({ _id: session.userId, isActive: true }).select('_id loginIdentifier isActive');
    if (!user) throw new ApiError(401, 'SESSION_INVALID', 'Your session is invalid or expired.');
    req.admin = user;
    req.adminSession = session;
    return next();
  });
}

export function requireCsrf(req, res, next) {
  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.get('x-csrf-token');
  if (!cookieToken || !headerToken ||
      !/^[A-Za-z0-9_-]{43}$/.test(cookieToken) ||
      !/^[A-Za-z0-9_-]{43}$/.test(headerToken) ||
      !timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))) {
    return next(new ApiError(403, 'CSRF_INVALID', 'A valid CSRF token is required.'));
  }
  return next();
}
