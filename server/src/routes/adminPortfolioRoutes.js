import { Router } from 'express';
import multer from 'multer';
import { createAuthenticationMiddleware, requireCsrf } from '../middleware/authenticate.js';
import { createPortfolioController } from '../controllers/portfolioController.js';
import { MAX_IMAGE_UPLOAD_BYTES } from '../services/mediaService.js';
import { MEDIA_UPLOAD_RATE_LIMIT, createRateLimitMiddleware } from '../middleware/rateLimitPolicies.js';

export function createAdminPortfolioRoutes({ models, portfolioService, mediaService, deploymentService, config, rateLimitStoreFactory }) {
  const router = Router();
  const authenticate = createAuthenticationMiddleware({ ...models, config });
  const controller = createPortfolioController({ portfolioService, mediaService, deploymentService });
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_UPLOAD_BYTES, files: 1, fields: 0, parts: 1 },
  });
  const uploadLimiter = createRateLimitMiddleware(MEDIA_UPLOAD_RATE_LIMIT, rateLimitStoreFactory);
  router.use(authenticate);
  router.get('/draft', controller.getDraft);
  router.get('/preview', controller.getPreview);
  router.get('/compare', controller.compareDraft);
  router.get('/versions', controller.listVersions);
  router.get('/versions/:version/compare', controller.compareVersion);
  router.get('/versions/:version', controller.getVersion);
  router.get('/deployment', controller.getDeploymentStatus);
  router.put('/draft', requireCsrf, controller.updateDraft);
  router.post('/draft/initialize', requireCsrf, controller.initializeDraft);
  router.post('/draft/discard', requireCsrf, controller.discardDraft);
  router.post('/media/:kind', uploadLimiter, requireCsrf, upload.single('file'), controller.uploadMedia);
  router.post('/publish', requireCsrf, controller.publish);
  router.post('/versions/:version/rollback', requireCsrf, controller.rollback);
  router.post('/deployment/retry', requireCsrf, controller.retryDeployment);
  return router;
}
