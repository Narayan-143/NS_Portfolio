import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { clearAdminReadCache, portfolioApi, setCsrfToken, setUnauthorizedHandler } from '../services/portfolioApi';
import { initializeEditorDraft } from './utils/editorDraftBootstrap';
import { mergeDraftContent } from './utils/editorForm';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const [authStatus, setAuthStatus] = useState('checking');
  const [admin, setAdmin] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [refreshingDraft, setRefreshingDraft] = useState(false);
  const [draftRefreshError, setDraftRefreshError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [bootstrapError, setBootstrapError] = useState('');
  const [dirtySources, setDirtySources] = useState({});
  const notify = useCallback((message, kind = 'success') => setToast({ id: Date.now(), message, kind }), []);
  const setUnsavedChanges = useCallback((dirty, source = 'default') => {
    if (source === '*') {
      setDirtySources({});
      return;
    }
    setDirtySources((current) => {
      if (Boolean(current[source]) === Boolean(dirty)) return current;
      const next = { ...current };
      if (dirty) next[source] = true;
      else delete next[source];
      return next;
    });
  }, []);
  const unsavedChanges = Object.values(dirtySources).some(Boolean);
  const clearSession = useCallback(() => {
    clearAdminReadCache(); setCsrfToken(''); setAdmin(null); setSnapshot(null); setAuthStatus('anonymous'); setDirtySources({});
  }, []);
  const loadEditorDraft = useCallback(async () => {
    const latestSnapshot = await initializeEditorDraft(portfolioApi.initializeDraft);
    setSnapshot(latestSnapshot);
    setDraftRefreshError('');
    return latestSnapshot;
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    let active = true;
    (async () => {
      try {
        const me = await portfolioApi.me();
        if (!active) return;
        setBootstrapError('');
        setAdmin(me.user); setAuthStatus('authenticated'); setLoadingDraft(true);
        const loadedSnapshot = await loadEditorDraft();
        if (active) setSnapshot(loadedSnapshot);
      } catch (error) {
        if (active && error.status !== 401) {
          setBootstrapError(error.message);
          notify(error.message, 'error');
        }
      } finally {
        if (active) {
          setLoadingDraft(false);
          setAuthStatus((current) => current === 'checking' ? 'anonymous' : current);
        }
      }
    })();
    return () => { active = false; setUnauthorizedHandler(null); };
  }, [clearSession, loadEditorDraft, notify]);

  const login = useCallback(async (identifier, password) => {
    const result = await portfolioApi.login(identifier, password);
    setBootstrapError('');
    setAdmin(result.user); setAuthStatus('authenticated'); setLoadingDraft(true);
    try {
      await loadEditorDraft();
      return result.user;
    } catch (error) {
      clearSession();
      throw error;
    } finally { setLoadingDraft(false); }
  }, [clearSession, loadEditorDraft]);

  const logout = useCallback(async () => {
    try { await portfolioApi.logout(); } finally { clearSession(); }
  }, [clearSession]);

  const saveContent = useCallback(async (content, changeNote = 'Updated portfolio draft', assets) => {
    setSaving(true);
    try {
      const completeContent = mergeDraftContent(snapshot?.content, content);
      const result = await portfolioApi.saveDraft(completeContent, assets, changeNote);
      setSnapshot(result.snapshot);
      notify('Draft saved successfully.');
      return result.snapshot;
    } catch (error) {
      notify(error.message, 'error');
      throw error;
    } finally { setSaving(false); }
  }, [notify, snapshot]);

  const value = useMemo(() => ({
    authStatus, admin, snapshot, content: snapshot?.content || null, loadingDraft, refreshingDraft, draftRefreshError, saving, toast, bootstrapError, unsavedChanges, setUnsavedChanges,
    dismissToast: () => setToast(null), login, logout, saveContent, notify,
    refreshDraft: async () => {
      setRefreshingDraft(true);
      setDraftRefreshError('');
      try {
        await loadEditorDraft();
      } catch (error) {
        setDraftRefreshError(error.message);
        notify(error.message, 'error');
        throw error;
      }
      finally { setRefreshingDraft(false); }
    },
  }), [authStatus, admin, snapshot, loadingDraft, refreshingDraft, draftRefreshError, saving, toast, bootstrapError, unsavedChanges, setUnsavedChanges, login, logout, saveContent, notify, loadEditorDraft]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error('useAdmin must be used within AdminProvider.');
  return value;
}
