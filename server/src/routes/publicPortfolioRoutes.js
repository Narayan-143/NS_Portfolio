import { Router } from 'express';
import { createPortfolioController } from '../controllers/portfolioController.js';

export function createPublicPortfolioRoutes({ portfolioService }) {
  const router = Router();
  router.get('/', createPortfolioController({ portfolioService }).getPublished);
  return router;
}
