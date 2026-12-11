import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, GitCompareArrows, History, Send, Trash2 } from 'lucide-react';
import { portfolioApi } from '../../services/portfolioApi';
import { createEditorAssetSeed, createEditorDraftSeed, LOCAL_PORTFOLIO_SEED_VERSION } from '../utils/editorDraftBootstrap';
import ContentComparison from '../components/ContentComparison';
import { useAdmin } from '../AdminContext';

function Confirm({ title, children, confirmLabel, onCancel, onConfirm, busy, danger = false }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="presentation">
    <section role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-lg rounded-2xl border border-cream/10 bg-chocolate-900 p-5 shadow-2xl sm:p-6">
      <h2 id="confirm-title" className="text-lg font-extrabold">{title}</h2><div className="mt-3 space-y-3 text-sm leading-relaxed text-cream/65">{children}</div>
      <div className="mt-6 flex justify-end gap-2"><button disabled={busy} onClick={onCancel} className="min-h-10 rounded-lg border border-cream/15 px-4 text-sm">Cancel</button><button disabled={busy} onClick={onConfirm} className={'min-h-10 rounded-lg px-4 text-sm font-bold disabled:opacity-50 ' + (danger ? 'bg-rose-700' : 'bg-burnt')}>{busy ? 'Working…' : confirmLabel}</button></div>
    </section>
  </div>;
}

export default function PublishingPage() {
  const { snapshot, refreshDraft, notify } = useAdmin();
  const navigate = useNavigate();
  const [metadata, setMetadata] = useState(null);
  const [deployment, setDeployment] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [dialog, setDialog] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [publishErrors, setPublishErrors] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareLoading, setCompareLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      const [versions, compared, deploymentResponse] = await Promise.all([
        portfolioApi.listVersions({ force: true }), portfolioApi.compareDraft({ force: true }), portfolioApi.getDeploymentStatus(),
      ]);
      setMetadata(versions); setComparison(compared); setDeployment(deploymentResponse.deployment);
    }
    catch (error) { notify(error.message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { refresh(); }, [snapshot?.updatedAt, snapshot?.version]);
  useEffect(() => {
    if (!['pending', 'deploying'].includes(deployment?.status)) return undefined;
    const timer = setInterval(async () => {
      try { const result = await portfolioApi.getDeploymentStatus(); setDeployment(result.deployment); }
      catch (error) { notify(error.message, 'error'); }
    }, 10_000);
    return () => clearInterval(timer);
  }, [deployment?.status, deployment?.publishedVersion]);
  const currentVersion = metadata?.currentVersion || 0;
  const hasChanges = comparison?.comparison?.hasChanges ?? currentVersion === 0;
  const totals = comparison?.comparison?.totals || { added: 0, removed: 0, modified: 0 };
  const summarize = () => Object.entries(comparison?.comparison?.summary || {}).map(([label, counts]) => `${label}: ${counts.added} added, ${counts.removed} removed, ${counts.modified} modified`);

  const perform = async (action) => {
    setBusy(true);
    setPublishErrors([]);
    try {
      if (action === 'publish') {
        const result = await portfolioApi.publishDraft(note);
        setDeployment(result.deployment);
        notify(`Published portfolio version ${result.publishedSnapshot.version}.`);
      } else {
        await portfolioApi.discardDraft(createEditorDraftSeed(), createEditorAssetSeed(), LOCAL_PORTFOLIO_SEED_VERSION);
        notify('Unpublished draft changes were discarded.');
      }
      setDialog(''); setNote(''); await refreshDraft(); await refresh();
    } catch (error) {
      if (action === 'publish' && error.code === 'PUBLISH_VALIDATION_ERROR' && Array.isArray(error.details)) {
        setPublishErrors(error.details);
      }
      notify(error.message, 'error');
    }
    finally { setBusy(false); }
  };

  const retryDeployment = async () => {
    setBusy(true);
    try {
      const result = await portfolioApi.retryDeployment();
      setDeployment(result.deployment);
      notify(result.deployment.status === 'deploying'
        ? 'Deployment is already in progress.'
        : 'Deployment retry queued for the current published version.');
    } catch (error) { notify(error.message, 'error'); }
    finally { setBusy(false); }
  };

  const deploymentLabel = {
    pending: 'Deployment pending',
    deploying: 'Deployment accepted · verifying production',
    deployed: 'Production version verified',
    failed: 'Deployment failed',
    not_configured: deployment?.publishedVersion ? 'Automatic deployment not configured' : 'No published version to deploy',
  }[deployment?.status] || 'Deployment status unavailable';

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-mono uppercase tracking-[.2em] text-burnt">Release management</p><h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">Publishing</h2><p className="mt-1 text-sm text-cream/55">Draft edits remain private until you publish a version.</p></div><Link to="/admin/history" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-cream/15 px-3 text-sm hover:border-burnt/50"><History className="h-4 w-4"/>Version history</Link></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[['Draft status', 'Draft'], ['Published version', currentVersion ? `Version ${currentVersion}` : 'Not published'], ['Last published', metadata?.publishedAt ? new Date(metadata.publishedAt).toLocaleString() : 'Never'], ['Last saved', snapshot?.updatedAt ? new Date(snapshot.updatedAt).toLocaleString() : 'Not saved']].map(([label, value]) => <div key={label} className="rounded-2xl border border-cream/10 bg-chocolate-900/65 p-4"><p className="text-xs text-cream/45">{label}</p><p className="mt-2 text-sm font-bold">{loading ? 'Loading…' : value}</p></div>)}
    </section>
    <section className="rounded-2xl border border-cream/10 bg-chocolate-900/65 p-5 sm:p-6" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-bold">Production deployment</h3>
          <p className="mt-1 text-sm text-cream/70">{deploymentLabel}{deployment?.publishedVersion ? ` · Version ${deployment.publishedVersion}` : ''}</p>
          {deployment?.status === 'pending' && <p className="mt-1 text-xs text-cream/45">The publication is saved. Vercel has not yet accepted the deployment request.</p>}
          {deployment?.status === 'deploying' && <p className="mt-1 text-xs text-cream/45">Vercel accepted the request; production is not marked updated until its served snapshot version is verified.</p>}
          {deployment?.status === 'deployed' && <p className="mt-1 text-xs text-emerald-100/70">Production serves published version {deployment.deployedVersion}.</p>}
          {deployment?.status === 'not_configured' && deployment?.publishedVersion && <p className="mt-1 text-xs text-cream/45">Configure the backend Vercel deployment settings to enable automatic deployment.</p>}
          {deployment?.status === 'not_configured' && !deployment?.publishedVersion && <p className="mt-1 text-xs text-cream/45">Publish a version to create the first production deployment.</p>}
          {deployment?.lastError && <p role="alert" className="mt-2 text-xs text-amber-100">{deployment.lastError}</p>}
        </div>
        {deployment?.status === 'failed' && <button type="button" disabled={busy || loading} onClick={retryDeployment} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-burnt px-4 text-sm font-bold disabled:opacity-50">{busy ? 'Retrying…' : 'Retry deployment'}</button>}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-cream/45">
        <span>Last attempt: {deployment?.lastAttemptAt ? new Date(deployment.lastAttemptAt).toLocaleString() : 'Not attempted'}</span>
        <span>Production verified: {deployment?.productionVerifiedAt ? new Date(deployment.productionVerifiedAt).toLocaleString() : 'Not verified'}</span>
      </div>
    </section>
    <section className="rounded-2xl border border-cream/10 bg-chocolate-900/65 p-5 sm:p-6"><div className="flex flex-wrap items-center gap-2"><span className={'rounded-full border px-3 py-1.5 text-xs font-bold ' + (hasChanges ? 'border-amber-300/25 bg-amber-200/10 text-amber-100' : 'border-emerald-300/20 bg-emerald-200/10 text-emerald-100')}>{hasChanges ? 'Unpublished changes' : 'Draft matches published'}</span><span className="text-xs text-cream/45">{totals.added} added · {totals.modified} modified · {totals.removed} removed</span></div>
      <div className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        <Link to="/admin/preview" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-chocolate-950 px-4 text-sm font-semibold hover:bg-chocolate-800"><Eye className="h-4 w-4 text-burnt"/>Preview draft</Link>
        <button onClick={async () => { setCompareLoading(true); try { setComparison(await portfolioApi.compareDraft({ force: true })); setCompareOpen(true); } catch (error) { notify(error.message, 'error'); } finally { setCompareLoading(false); } }} disabled={compareLoading} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-chocolate-950 px-4 text-sm font-semibold hover:bg-chocolate-800 disabled:opacity-50"><GitCompareArrows className="h-4 w-4 text-burnt"/>{compareLoading ? 'Comparing…' : 'Compare content'}</button>
        <button disabled={!hasChanges || loading || !comparison || !metadata} onClick={() => { setNote(''); setPublishErrors([]); setDialog('publish'); }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-burnt px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"><Send className="h-4 w-4"/>Publish</button>
        <Link to="/admin/history" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cream/10 px-4 text-sm font-semibold hover:border-burnt/50"><History className="h-4 w-4 text-burnt"/>View version history</Link>
        <button disabled={!hasChanges || loading || !comparison} onClick={() => setDialog('discard')} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-300/20 px-4 text-sm font-semibold text-rose-100 hover:bg-rose-950/30 disabled:opacity-40"><Trash2 className="h-4 w-4"/>Discard draft changes</button>
      </div>
    </section>
    {compareOpen && comparison && <ContentComparison previous={comparison.previousPublished} current={comparison.currentDraft} onClose={() => setCompareOpen(false)} />}
    {dialog === 'publish' && <Confirm title="Publish this draft?" confirmLabel={`Publish version ${currentVersion + 1}`} busy={busy} onCancel={() => setDialog('')} onConfirm={() => perform('publish')}><p>Current published version: <strong className="text-cream">{currentVersion || 'None'}</strong>. This creates version <strong className="text-cream">{currentVersion + 1}</strong> and makes the draft publicly available.</p><p>Change summary: {totals.added} added, {totals.modified} modified, {totals.removed} removed.</p>{publishErrors.length > 0 && <div role="alert" className="rounded-lg border border-rose-300/25 bg-rose-950/40 p-3"><p className="font-bold text-rose-100">Fix these fields before publishing:</p><ul className="mt-2 max-h-40 list-inside list-disc space-y-1 overflow-auto text-xs text-rose-100/85">{publishErrors.map((issue, index) => <li key={`${issue.path?.join('.')}-${index}`}><strong>{issue.path?.length ? issue.path.join(' › ') : 'Portfolio'}:</strong> {issue.message}</li>)}</ul></div>}<label className="block text-xs">Change note<input value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} className="mt-1 min-h-10 w-full rounded-lg border border-cream/15 bg-chocolate-950 px-3 text-sm text-cream" placeholder="Optional release note"/></label><p className="font-semibold text-amber-100">This content will become publicly visible.</p></Confirm>}
    {dialog === 'discard' && <Confirm title="Discard unpublished changes?" confirmLabel="Discard changes" danger busy={busy} onCancel={() => setDialog('')} onConfirm={() => perform('discard')}><p>This restores the draft from the latest published portfolio, or from the initial imported portfolio if nothing has been published. Unpublished changes will be lost.</p><p>Published and archived versions will not change.</p></Confirm>}
  </div>;
}
