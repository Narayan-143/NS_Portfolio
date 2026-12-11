import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, Save } from 'lucide-react';
import { getResumeSource, normalizeResumeUrl, resolveResumeHref } from '../../data/resumeUrl';
import { useAdmin } from '../AdminContext';
import MediaUploadControl from './MediaUploadControl';
import { buildResumeDraftUpdate } from '../utils/resumeDraft';

const LOCAL_RESUME = { provider: 'local', assetId: '', secureUrl: '', resourceType: 'document', altText: 'Resume PDF', localPath: '/resume.pdf' };

export default function ResumeConfigurationEditor() {
  const { content, snapshot, saving, saveContent, setUnsavedChanges } = useAdmin();
  const dirtySource = 'asset:resume';
  const savedAsset = snapshot?.assets?.resume || LOCAL_RESUME;
  const savedPersonalInfo = snapshot?.content?.personalInfo || content?.personalInfo || {};
  const savedSource = getResumeSource(savedPersonalInfo, savedAsset);
  const savedHref = resolveResumeHref(savedPersonalInfo, savedAsset);
  const [source, setSource] = useState(savedSource);
  const [externalUrl, setExternalUrl] = useState(() => savedPersonalInfo.resumeUrl || '');
  const [asset, setAsset] = useState(() => ({ ...LOCAL_RESUME, ...savedAsset }));
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (dirty) return;
    const currentAsset = snapshot?.assets?.resume || LOCAL_RESUME;
    const personalInfo = snapshot?.content?.personalInfo || content?.personalInfo || {};
    setSource(getResumeSource(personalInfo, currentAsset));
    setExternalUrl(personalInfo.resumeUrl || '');
    setAsset({ ...LOCAL_RESUME, ...currentAsset });
    setError('');
    setUnsavedChanges(false, dirtySource);
  }, [snapshot?._id, snapshot?.updatedAt]);

  const markDirty = () => { setDirty(true); setUnsavedChanges(true, dirtySource); };
  const chooseSource = (nextSource) => { setSource(nextSource); setError(''); markDirty(); };
  const uploadComplete = (uploaded) => { setAsset({ ...uploaded, localPath: '' }); setSource('upload'); setError(''); markDirty(); };

  const save = async (event) => {
    event.preventDefault();
    const update = buildResumeDraftUpdate(content || {}, source, asset, externalUrl);
    if (!update.ok) { setError(update.error); return; }
    setError('');
    try {
      const saved = await saveContent(update.content, 'Updated Hero resume configuration', update.assets);
      const nextAsset = saved?.assets?.resume || update.assets.resume;
      const nextContent = saved?.content || update.content;
      setAsset({ ...LOCAL_RESUME, ...nextAsset });
      setExternalUrl(nextContent.personalInfo?.resumeUrl || update.href);
      setSource(nextContent.personalInfo?.resumeSource || source);
      setDirty(false);
      setUnsavedChanges(false, dirtySource);
    } catch { /* Preserve the selected values for retry. */ }
  };

  const selectedHref = source === 'external'
    ? normalizeResumeUrl(externalUrl).url || ''
    : asset.provider === 'cloudinary' ? asset.secureUrl : '';
  const savedSourceLabel = savedSource === 'external' ? 'External URL' : savedAsset.provider === 'cloudinary' ? 'Cloudinary Upload' : 'Local fallback';
  const savedUrlStatus = savedSource === 'external'
    ? 'External URL saved'
    : savedAsset.provider === 'cloudinary' ? 'Cloudinary PDF uploaded' : 'Using the retained local resume fallback';

  return <form onSubmit={save} className="rounded-2xl border border-cream/10 bg-chocolate-900/70 p-4 sm:p-6">
    <div className="mb-4"><h3 className="font-bold">Resume Configuration</h3><p className="mt-1 text-xs text-cream/50">Choose the resume source used by draft preview. Publishing the draft makes that configuration public.</p></div>

    <div className="mb-5 rounded-xl border border-cream/10 bg-chocolate-950/60 p-3.5" aria-live="polite">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-cream/50">Currently saved in draft</p>
      <p className="mt-1 text-sm font-semibold">{savedSourceLabel}</p>
      <p className="mt-1 break-all text-xs text-cream/55">{savedUrlStatus}{savedHref ? ` · ${savedHref}` : ''}</p>
      {savedHref && <a href={savedHref} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-xs text-burnt-200 hover:underline"><ExternalLink className="h-3.5 w-3.5"/>Open currently saved resume</a>}
    </div>

    <fieldset>
      <legend className="mb-2 text-xs font-semibold text-cream/75">Resume source</legend>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Resume source">
        <button type="button" aria-pressed={source === 'external'} onClick={() => chooseSource('external')} className={'min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold ' + (source === 'external' ? 'border-burnt bg-burnt/15 text-cream' : 'border-cream/10 text-cream/60')}>External URL</button>
        <button type="button" aria-pressed={source === 'upload'} onClick={() => chooseSource('upload')} className={'min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold ' + (source === 'upload' ? 'border-burnt bg-burnt/15 text-cream' : 'border-cream/10 text-cream/60')}>Cloudinary Upload</button>
      </div>
    </fieldset>

    {source === 'external' ? <div className="mt-4 space-y-2">
      <label htmlFor="hero-resume-url" className="block text-xs font-semibold">Resume URL</label>
      <input id="hero-resume-url" type="text" inputMode="url" value={externalUrl} onChange={(event) => { setExternalUrl(event.target.value); setError(''); markDirty(); }} placeholder="https://…" aria-invalid={Boolean(error)} aria-describedby={'hero-resume-help' + (error ? ' hero-resume-error' : '')} className="min-h-11 w-full rounded-lg border border-cream/15 bg-chocolate-950 px-3 text-sm text-cream" />
      <p id="hero-resume-help" className="text-xs leading-relaxed text-cream/50">Enter an HTTPS PDF URL or Google Drive file share link. For Drive, set access to “Anyone with the link” as Viewer. Private files cannot be opened by visitors.</p>
      {selectedHref && <a href={selectedHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 text-xs text-burnt-200 hover:underline"><ExternalLink className="h-3.5 w-3.5"/>Open selected external URL</a>}
      {error && <p id="hero-resume-error" role="alert" className="text-xs text-rose-200">{error}</p>}
    </div> : <div className="mt-4 space-y-3">
      <MediaUploadControl kind="resume" onUploaded={uploadComplete} />
      {asset.provider === 'cloudinary' && asset.secureUrl
        ? <div className="rounded-lg border border-emerald-300/15 bg-emerald-200/5 p-3 text-xs text-emerald-100"><p className="font-semibold">Cloudinary PDF selected</p><a href={asset.secureUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1.5 break-all hover:underline"><FileText className="h-3.5 w-3.5 shrink-0"/>{asset.secureUrl}</a>{dirty && <p className="mt-1 text-amber-100/70">Selection has unsaved changes.</p>}</div>
        : <p className="rounded-lg border border-amber-200/15 bg-amber-100/5 p-3 text-xs text-amber-100/80">No Cloudinary resume file is selected. Upload a PDF to use Cloudinary instead of the currently saved external URL or local fallback.</p>}
      {error && <p role="alert" className="text-xs text-rose-200">{error}</p>}
    </div>}

    {dirty && <p className="mt-4 text-xs text-amber-100/80">Unsaved resume configuration.</p>}
    <div className="mt-5 flex justify-end"><button disabled={saving || !dirty} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-burnt px-4 text-sm font-bold disabled:opacity-50"><Save className="h-4 w-4"/>{saving ? 'Saving…' : 'Save resume configuration to draft'}</button></div>
  </form>;
}
