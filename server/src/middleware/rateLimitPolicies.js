import rateLimit from 'express-rate-limit';

export const API_RATE_LIMIT = Object.freeze({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

export const LOGIN_RATE_LIMIT = Object.freeze({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: Object.freeze({
    success: false,
    error: { code: 'LOGIN_RATE_LIMITED', message: 'Too many login attempts. Try again later.' },
  }),
});

export const MEDIA_UPLOAD_RATE_LIMIT = Object.freeze({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

export function createRateLimitMiddleware(policy, storeFactory) {
  return rateLimit({
    ...policy,
    ...(storeFactory ? { store: storeFactory() } : {}),
  });
}
