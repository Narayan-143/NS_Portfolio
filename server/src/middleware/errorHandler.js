import { ApiError } from '../utils/http.js';

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', 'The requested endpoint was not found.'));
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const isApiError = err instanceof ApiError;
  const isValidationError = err?.name === 'ValidationError' || err?.name === 'CastError';
  const isDuplicateError = err?.code === 11000;
  const isUploadSizeError = err?.code === 'LIMIT_FILE_SIZE';
  const isUploadParseError = typeof err?.code === 'string' && err.code.startsWith('LIMIT_');
  const status = isApiError ? err.status : isValidationError ? 400 : isDuplicateError ? 409 : isUploadSizeError ? 413 : isUploadParseError ? 400
    : (err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500);
  const production = req.app.locals.config?.isProduction;
  const message = isApiError ? err.message : isValidationError ? 'The supplied data is invalid.'
    : isDuplicateError ? 'A record with that unique value already exists.'
    : isUploadSizeError ? 'The uploaded file exceeds the 8 MiB upload limit.'
    : isUploadParseError ? 'The upload must contain one file and no form fields.'
      : status === 413 ? 'Request body is too large.'
        : status === 400 ? 'The request could not be parsed.' : 'An unexpected server error occurred.';
  const code = isApiError ? err.code : isValidationError ? 'DATABASE_VALIDATION_ERROR'
    : isDuplicateError ? 'DUPLICATE_RECORD'
    : isUploadSizeError ? 'UPLOAD_FILE_TOO_LARGE'
    : isUploadParseError ? 'UPLOAD_MULTIPART_INVALID'
      : status === 413 ? 'REQUEST_TOO_LARGE' : status === 400 ? 'BAD_REQUEST' : 'INTERNAL_ERROR';
  const body = { success: false, error: { code, message } };
  if (isApiError && err.details && (!production || err.code === 'PUBLISH_VALIDATION_ERROR')) body.error.details = err.details;
  if (!production && !isApiError) req.log?.error?.(err);
  return res.status(status).json(body);
}
