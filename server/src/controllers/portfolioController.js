import { publishRequestSchema, rollbackRequestSchema, validateDraftInitialization, validateDraftUpdate } from '../validators/portfolio.js';
import { ApiError, asyncHandler, success } from '../utils/http.js';

export function createPortfolioController({ portfolioService, mediaService, deploymentService }) {
  return {
    getDraft: asyncHandler(async (req, res) => success(res, { snapshot: await portfolioService.getOrCreateDraft(req.admin._id) })),
    updateDraft: asyncHandler(async (req, res) => {
      const parsed = validateDraftUpdate(req.body);
      if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Draft content is invalid.', parsed.error.issues);
      return success(res, { snapshot: await portfolioService.updateDraft(req.admin._id, parsed.data) });
    }),
    initializeDraft: asyncHandler(async (req, res) => {
      const parsed = validateDraftInitialization(req.body);
      if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Portfolio initialization payload is invalid.', parsed.error.issues);
      return success(res, await portfolioService.initializeDraftFromLocalPortfolio(req.admin._id, parsed.data));
    }),
    getPublished: asyncHandler(async (req, res) => {
      res.set('Cache-Control', 'no-store');
      const snapshot = await portfolioService.getPublished();
      if (!snapshot) throw new ApiError(404, 'PUBLISHED_PORTFOLIO_NOT_FOUND', 'No portfolio has been published yet.');
      return success(res, { snapshot: {
        content: snapshot.content, assets: snapshot.assets,
        version: snapshot.version, publishedAt: snapshot.publishedAt,
      } });
    }),
    getPreview: asyncHandler(async (req, res) => success(res, { preview: await portfolioService.getDraftPreview(req.admin._id) })),
    uploadMedia: asyncHandler(async (req, res) => success(res, { asset: await mediaService.upload(req.params.kind, req.file) }, 201)),
    discardDraft: asyncHandler(async (req, res) => {
      const body = req.body || {};
      let baseline = null;
      if (Object.keys(body).length) {
        const parsed = validateDraftInitialization(body);
        if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Draft restoration baseline is invalid.', parsed.error.issues);
        baseline = parsed.data;
      }
      return success(res, { snapshot: await portfolioService.discardDraft(req.admin._id, baseline) });
    }),
    publish: asyncHandler(async (req, res) => {
      const parsed = publishRequestSchema.safeParse(req.body || {});
      if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Publish request is invalid.', parsed.error.issues);
      return success(res, await portfolioService.publishDraft(req.admin._id, parsed.data.changeNote || ''), 201);
    }),
    listVersions: asyncHandler(async (req, res) => success(res, await portfolioService.listVersions())),
    getVersion: asyncHandler(async (req, res) => success(res, { snapshot: await portfolioService.getVersion(Number(req.params.version)) })),
    compareDraft: asyncHandler(async (req, res) => success(res, await portfolioService.compareDraft(req.admin._id))),
    compareVersion: asyncHandler(async (req, res) => success(res, await portfolioService.compareVersion(Number(req.params.version), req.admin._id))),
    rollback: asyncHandler(async (req, res) => {
      const parsed = rollbackRequestSchema.safeParse(req.body || {});
      if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Rollback request is invalid.', parsed.error.issues);
      const note = parsed.data.changeNote || '';
      const result = await portfolioService.rollbackToVersion(req.admin._id, Number(req.params.version), note);
      return success(res, result, 201);
    }),
    getDeploymentStatus: asyncHandler(async (req, res) => success(res, { deployment: await deploymentService.getStatus() })),
    retryDeployment: asyncHandler(async (req, res) => success(res, { deployment: await deploymentService.retryCurrent() })),
  };
}
