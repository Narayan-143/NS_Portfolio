import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, LoaderCircle, Monitor, Smartphone } from 'lucide-react';
import Home from '../../pages/Home';
import { portfolioApi } from '../../services/portfolioApi';
import { useAdmin } from '../AdminContext';

export default function PreviewPage() {
  const { snapshot: draftSnapshot } = useAdmin();
  const [params] = useSearchParams();
  const version = params.get('version');
  const draftRevision = version ? null : draftSnapshot?.updatedAt;
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState('');
  const [width, setWidth] = useState('desktop');
  useEffect(() => {
    let active = true;
    setError('');
    (version ? portfolioApi.getVersion(version).then((result) => result.snapshot) : portfolioApi.previewDraft({ force: true }).then((result) => result.preview))
      .then((data) => { if (active) setSnapshot(data); })
      .catch((reason) => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, [version, draftRevision]);
  return <div className="min-h-screen bg-chocolate-950 text-cream">
    <header className="sticky top-0 z-[100] flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-amber-200/20 bg-chocolate-950/95 px-3 py-2 text-xs shadow-lg backdrop-blur sm:px-5">
      <div className="flex items-center gap-2"><Link to={version ? '/admin/history' : '/admin/publishing'} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-cream/75 hover:bg-cream/10"><ArrowLeft className="h-4 w-4"/><span className="hidden sm:inline">Return to admin</span><span className="sm:hidden">Admin</span></Link><span className="rounded-full border border-amber-300/30 bg-amber-200/10 px-2.5 py-1 font-bold text-amber-100">{version ? `Historical preview · v${version}` : 'Preview Mode · Draft'}</span></div>
      <div className="flex items-center gap-1 rounded-lg border border-cream/10 bg-chocolate-900 p-1"><button onClick={() => setWidth('desktop')} aria-label="Desktop preview" className={'rounded-md p-1.5 ' + (width === 'desktop' ? 'bg-burnt text-white' : 'text-cream/50')}><Monitor className="h-4 w-4"/></button><button onClick={() => setWidth('mobile')} aria-label="Mobile preview" className={'rounded-md p-1.5 ' + (width === 'mobile' ? 'bg-burnt text-white' : 'text-cream/50')}><Smartphone className="h-4 w-4"/></button></div>
    </header>
    {error && <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-rose-300/20 bg-rose-950/40 p-5 text-sm">Preview could not be loaded: {error}<div className="mt-3"><Link to="/admin/publishing" className="text-burnt">Return to admin</Link></div></div>}
    {!snapshot && !error && <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-cream/55"><LoaderCircle className="h-5 w-5 animate-spin"/>Loading protected preview…</div>}
    {snapshot && <main className={'mx-auto transition-all duration-300 ' + (width === 'mobile' ? 'w-[min(100%,390px)] overflow-hidden border-x border-cream/10 shadow-2xl' : 'w-full')}><Home mode="preview" portfolioContent={snapshot.content} assets={snapshot.assets}/></main>}
  </div>;
}
