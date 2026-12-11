import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import AdminUser from './models/AdminUser.js';
import AdminSession from './models/AdminSession.js';
import PortfolioSnapshot from './models/PortfolioSnapshot.js';
import PublishingState from './models/PublishingState.js';
import { createAuthService } from './services/authService.js';
import { createPortfolioService } from './services/portfolioService.js';
import { createVercelDeploymentService } from './services/vercelDeploymentService.js';
import { createMediaService } from './services/mediaService.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createAdminPortfolioRoutes } from './routes/adminPortfolioRoutes.js';
import { createPublicPortfolioRoutes } from './routes/publicPortfolioRoutes.js';
import { createOriginGuard } from './middleware/origin.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { API_RATE_LIMIT, createRateLimitMiddleware } from './middleware/rateLimitPolicies.js';

export function createApp({ config, models = { AdminUser, AdminSession, PortfolioSnapshot, PublishingState }, mediaService, deploymentService, rateLimitStoreFactory, workerClientIpHeader }) {
  const app = express();
  app.locals.config = config;
  if (workerClientIpHeader) {
    app.use((req, res, next) => {
      const clientIp = req.get(workerClientIpHeader);
      if (clientIp) Object.defineProperty(req, 'ip', { configurable: true, value: clientIp });
      next();
    });
  }
  const authService = createAuthService({ AdminUser: models.AdminUser, AdminSession: models.AdminSession, config });
  const portfolioService = createPortfolioService({
    PortfolioSnapshot: models.PortfolioSnapshot, PublishingState: models.PublishingState,
    deploymentConfigured: Boolean(config.vercelDeployHookUrl),
  });
  const configuredDeploymentService = deploymentService || createVercelDeploymentService({ PublishingState: models.PublishingState, config });
  app.locals.deploymentService = configuredDeploymentService;
  const configuredMediaService = mediaService || createMediaService({ config });
  const originGuard = createOriginGuard(config.frontendOrigins);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin || config.frontendOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(originGuard);
  app.use('/api/v1', createRateLimitMiddleware(API_RATE_LIMIT, rateLimitStoreFactory));

  app.get('/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
  app.use('/api/v1/auth', createAuthRoutes({ models, authService, config, rateLimitStoreFactory }));
  app.use('/api/v1/admin/portfolio', createAdminPortfolioRoutes({ models, portfolioService, mediaService: configuredMediaService, deploymentService: configuredDeploymentService, config, rateLimitStoreFactory }));
  app.use('/api/v1/public/portfolio', createPublicPortfolioRoutes({ portfolioService }));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
