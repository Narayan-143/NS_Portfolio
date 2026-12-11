import React, { useState } from 'react';
import { LoaderCircle, Upload } from 'lucide-react';
import { portfolioApi } from '../../services/portfolioApi';

const uploadNotes = {
  portrait: 'JPEG, PNG or WebP · up to 8 MiB',
  project: 'JPEG, PNG or WebP · up to 8 MiB',
  resume: 'PDF only · up to 5 MiB',
};

export default function MediaUploadControl({ kind, onUploaded }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const accept = kind === 'resume' ? 'application/pdf,.pdf' : 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const result = await portfolioApi.uploadMedia(kind, file);
      onUploaded?.(result.asset);
    } catch (reason) {
      setError(reason.message || 'The upload failed. Try again.');
    } finally { setBusy(false); }
  };

  return <div className="rounded-xl border border-cream/10 bg-chocolate-950/50 p-3.5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-xs font-semibold text-cream/80">Upload a file to Cloudinary</p><p className="mt-1 text-[11px] text-cream/45">{uploadNotes[kind]}</p></div>
      <label className={'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg bg-burnt px-3.5 text-xs font-bold hover:bg-burnt-600 ' + (busy ? 'pointer-events-none opacity-60' : '')}>
        {busy ? <LoaderCircle className="h-4 w-4 animate-spin"/> : <Upload className="h-4 w-4"/>}
        {busy ? 'Uploading…' : 'Choose file'}
        <input type="file" accept={accept} disabled={busy} onChange={upload} className="sr-only" aria-label={`Upload ${kind} file`} />
      </label>
    </div>
    {error && <p role="alert" className="mt-3 text-xs text-rose-200">{error}</p>}
  </div>;
}
