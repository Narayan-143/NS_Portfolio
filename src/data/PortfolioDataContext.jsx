import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { portfolioApi } from '../services/portfolioApi';
import { createLocalPortfolioView, createPortfolioView } from './portfolioDataView';
import { createPublishedArtifactView, getPublishedPortfolioArtifact } from './publishedPortfolio';

export const PortfolioDataContext = createContext(createLocalPortfolioView());

export function PortfolioDataProvider({ content, assets, mode, children }) {
  const explicitMode = mode || (content !== undefined ? 'preview' : 'public');
  const [publicState, setPublicState] = useState(() => ({
    view: createLocalPortfolioView(),
    dataStatus: 'loading',
    dataError: '',
  }));

  useEffect(() => {
    if (explicitMode === 'preview') return undefined;

    if (import.meta.env.PROD) {
      let active = true;
      getPublishedPortfolioArtifact().then((artifact) => {
        if (!active) return;
        if (artifact.source === 'local-fallback') {
          const view = createPublishedArtifactView(artifact);
          setPublicState({
            view,
            dataStatus: 'unpublished',
            dataError: '',
          });
          return;
        }
        setPublicState({
          view: createPublishedArtifactView(artifact),
          dataStatus: 'published',
          dataError: '',
        });
      }).catch((error) => {
        if (!active) return;
        const message = error?.message || 'The published portfolio artifact could not be loaded.';
        if (import.meta.env.DEV) console.warn('[Portfolio] Published artifact could not be loaded; displaying the local fallback.', message);
        setPublicState({
          view: createLocalPortfolioView({ dataStatus: 'fallback-error', dataError: message }),
          dataStatus: 'fallback-error',
          dataError: message,
        });
      });
      return () => { active = false; };
    }

    let active = true;
    let controller = null;
    let lastRequestAt = 0;
    let hasPublishedSnapshot = false;
    const loadPublished = async () => {
      if (!active || Date.now() - lastRequestAt < 5000) return;
      lastRequestAt = Date.now();
      controller?.abort();
      const requestController = new AbortController();
      controller = requestController;
      let timedOut = false;
      const timeout = setTimeout(() => { timedOut = true; requestController.abort(); }, 8000);
      try {
        const result = await portfolioApi.getPublishedPortfolio({ signal: requestController.signal });
        if (!active) return;
        if (!result?.snapshot?.content || typeof result.snapshot.content !== 'object') throw new Error('The published portfolio response did not contain content.');
        hasPublishedSnapshot = true;
        setPublicState({
          view: createPortfolioView(result.snapshot.content, result.snapshot.assets, { mode: 'public', dataStatus: 'published' }),
          dataStatus: 'published', dataError: '',
        });
      } catch (error) {
        if (!active || error.name === 'AbortError' && !timedOut) return;
        const dataStatus = error.status === 404 ? 'unpublished' : 'fallback-error';
        const message = timedOut ? 'The published portfolio request timed out.' : error.message;
        if (dataStatus === 'fallback-error' && import.meta.env.DEV) console.warn('[Portfolio] Published content could not be loaded; displaying the local fallback.', { status: error.status || null, message });
        if (!hasPublishedSnapshot) setPublicState({ view: createLocalPortfolioView({ dataStatus, dataError: message }), dataStatus, dataError: message });
      } finally { clearTimeout(timeout); }
    };
    const onPageActive = () => {
      if (document.visibilityState === 'visible') loadPublished();
    };
    loadPublished();
    window.addEventListener('focus', onPageActive);
    document.addEventListener('visibilitychange', onPageActive);

    return () => {
      active = false;
      window.removeEventListener('focus', onPageActive);
      document.removeEventListener('visibilitychange', onPageActive);
      controller?.abort();
    };
  }, [explicitMode]);

  const explicitView = useMemo(() => explicitMode === 'preview'
    ? createPortfolioView(content, assets, { mode: 'preview', dataStatus: 'preview' })
    : null, [explicitMode, content, assets]);
  const value = explicitView || publicState.view;
  return <PortfolioDataContext.Provider value={value}>{children}</PortfolioDataContext.Provider>;
}

export function usePortfolioData() {
  return useContext(PortfolioDataContext);
}
