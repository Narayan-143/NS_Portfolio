import { loginSchema } from '../validators/auth.js';
import { ApiError, asyncHandler, success } from '../utils/http.js';

export function createAuthController({ authService }) {
  return {
    login: asyncHandler(async (req, res) => {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Login input is invalid.', parsed.error.issues);
      return success(res, await authService.login(parsed.data, res));
    }),
    logout: asyncHandler(async (req, res) => success(res, await authService.logout(req, res))),
    me: asyncHandler(async (req, res) => success(res, {
      user: { id: String(req.admin._id), loginIdentifier: req.admin.loginIdentifier },
      csrfToken: req.cookies?.portfolio_csrf || '',
    })),
  };
}
