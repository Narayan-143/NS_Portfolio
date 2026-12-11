import { Router } from 'express';
import { createAuthenticationMiddleware, requireCsrf } from '../middleware/authenticate.js';
import { createAuthController } from '../controllers/authController.js';
import { LOGIN_RATE_LIMIT, createRateLimitMiddleware } from '../middleware/rateLimitPolicies.js';

export function createAuthRoutes({ models, authService, config, rateLimitStoreFactory }) {
  const router = Router();
  const authenticate = createAuthenticationMiddleware({ ...models, config });
  const controller = createAuthController({ authService });
  const loginLimiter = createRateLimitMiddleware(LOGIN_RATE_LIMIT, rateLimitStoreFactory);
  router.post('/login', loginLimiter, controller.login);
  router.post('/logout', requireCsrf, controller.logout);
  router.get('/me', authenticate, controller.me);
  return router;
}
