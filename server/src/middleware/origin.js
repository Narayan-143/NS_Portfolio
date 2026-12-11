import { ApiError } from '../utils/http.js';

export function createOriginGuard(allowedOrigins) {
  const allow = new Set(allowedOrigins);
  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.get('origin');
    if (origin && allow.has(origin)) return next();
    return next(new ApiError(403, 'ORIGIN_NOT_ALLOWED', 'This request origin is not allowed.'));
  };
}
