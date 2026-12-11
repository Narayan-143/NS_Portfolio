import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { ApiError } from '../utils/http.js';
import { CSRF_COOKIE, SESSION_COOKIE, hashToken } from '../middleware/authenticate.js';

export function createAuthService({ AdminUser, AdminSession, config }) {
  const cookieOptions = {
    httpOnly: true, secure: config.isProduction, sameSite: 'strict', path: '/api/v1',
    maxAge: config.sessionTtlHours * 60 * 60 * 1000,
  };
  const csrfOptions = {
    httpOnly: false, secure: config.isProduction, sameSite: 'strict', path: '/',
    maxAge: config.sessionTtlHours * 60 * 60 * 1000,
  };
  function clearAuthCookies(res) {
    res.clearCookie(SESSION_COOKIE, { ...cookieOptions, maxAge: undefined });
    res.clearCookie(CSRF_COOKIE, { ...csrfOptions, maxAge: undefined });
  }
  async function login({ loginIdentifier, password }, res) {
    const user = await AdminUser.findOne({ loginIdentifier: loginIdentifier.toLowerCase(), isActive: true })
      .select('+passwordHash +failedLoginCount');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      if (user) {
        user.failedLoginCount = Math.min((user.failedLoginCount || 0) + 1, 10);
        await user.save();
      }
      throw new ApiError(401, 'LOGIN_FAILED', 'The login identifier or password is incorrect.');
    }
    user.failedLoginCount = 0;
    user.lastLoginAt = new Date();
    await user.save();
    const rawToken = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + cookieOptions.maxAge);
    await AdminSession.create({ userId: user._id, tokenHash: hashToken(rawToken, config.sessionSecret), expiresAt });
    const csrfToken = randomBytes(32).toString('base64url');
    res.cookie(SESSION_COOKIE, rawToken, cookieOptions);
    res.cookie(CSRF_COOKIE, csrfToken, csrfOptions);
    return { user: { id: String(user._id), loginIdentifier: user.loginIdentifier }, csrfToken, expiresAt };
  }
  async function logout(req, res) {
    const rawToken = req.cookies?.[SESSION_COOKIE];
    if (rawToken) await AdminSession.deleteOne({ tokenHash: hashToken(rawToken, config.sessionSecret) });
    clearAuthCookies(res);
    return { loggedOut: true };
  }
  return { login, logout, clearAuthCookies, cookieOptions, csrfOptions };
}
