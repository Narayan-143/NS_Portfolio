import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import {
  Award, BriefcaseBusiness, ChevronLeft, CircleUserRound, FolderKanban, LoaderCircle,
  GraduationCap, LayoutDashboard, LogOut, Menu, MessageCircle, Settings2, ShieldCheck, Sparkles,
  Wrench, X, Send, History,
} from 'lucide-react';
import { useAdmin } from '../AdminContext';
import Toast from './Toast';

const sections = [
  { to: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: 'personal-info', label: 'Personal information', icon: CircleUserRound },
  { to: 'about', label: 'About', icon: Sparkles },
  { to: 'hero', label: 'Hero', icon: ShieldCheck },
  { to: 'projects', label: 'Projects', icon: FolderKanban },
  { to: 'skills', label: 'Skills', icon: Wrench },
  { to: 'experience', label: 'Experience', icon: BriefcaseBusiness },
  { to: 'education', label: 'Education', icon: GraduationCap },
  { to: 'certifications', label: 'Certifications', icon: Award },
  { to: 'contact', label: 'Contact', icon: MessageCircle },
  { to: 'settings', label: 'Footer & settings', icon: Settings2 },
  { to: 'publishing', label: 'Publishing', icon: Send },
  { to: 'history', label: 'Version history', icon: History },
];

function DraftStamp({ snapshot }) {
  const date = snapshot?.updatedAt ? new Date(snapshot.updatedAt).toLocaleString() : 'Not saved yet';
  return <div className="hidden items-center gap-2 rounded-lg border border-cream/10 bg-chocolate-950/50 px-3 py-2 text-xs sm:flex">
    <span className="h-2 w-2 rounded-full bg-amber-400" /><span className="font-semibold text-amber-100">Draft</span><span className="text-cream/45">· Saved {date}</span>
  </div>;
}

export default function AdminShell() {
  const { admin, snapshot, logout, saving, unsavedChanges, setUnsavedChanges, notify, refreshDraft, refreshingDraft, draftRefreshError } = useAdmin();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const outlet = useOutlet();
  const routeCache = useRef(new Map());
  const scrollPositions = useRef(new Map());
  const activeRoute = location.pathname + location.search;
  routeCache.current.set(activeRoute, outlet);

  useEffect(() => setDrawerOpen(false), [location.pathname]);
  useEffect(() => {
    window.scrollTo(0, scrollPositions.current.get(activeRoute) || 0);
    return () => { scrollPositions.current.set(activeRoute, window.scrollY); };
  }, [activeRoute]);
  useEffect(() => {
    const warn = (event) => {
      if (!unsavedChanges) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsavedChanges]);

  const guardedNavigation = (event, callback) => {
    if (!unsavedChanges) return callback();
    if (!window.confirm('You have unsaved form changes. Leave this page and discard them?')) {
      event.preventDefault();
      return;
    }
    setUnsavedChanges(false, '*');
    callback();
  };

  const doLogout = async () => {
    if (unsavedChanges && !window.confirm('You have unsaved changes. Log out and discard them?')) return;
    try { await logout(); navigate('/admin', { replace: true }); }
    catch (error) { notify(error.message, 'error'); }
  };

  const renderedRoutes = [...routeCache.current.entries()].map(([key, element]) => <div key={key} className={key === activeRoute ? '' : 'hidden'} aria-hidden={key !== activeRoute}>{element}</div>);
  if (location.pathname === '/admin/preview') return <>{renderedRoutes}</>;

  const sidebar = <div className="flex h-full flex-col">
    <div className="flex h-[72px] items-center gap-3 border-b border-cream/10 px-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-burnt/40 bg-burnt/10 text-burnt"><ShieldCheck className="h-5 w-5" /></div>
      <div><p className="font-extrabold tracking-tight">Portfolio CMS</p><p className="text-[10px] font-mono uppercase tracking-widest text-cream/40">Admin workspace</p></div>
      <button onClick={() => setDrawerOpen(false)} className="ml-auto rounded-lg p-2 text-cream/60 hover:bg-cream/10 lg:hidden" aria-label="Close menu"><X className="h-5 w-5" /></button>
    </div>
    <nav className="flex-1 space-y-1 overflow-y-auto p-3">
      {sections.map(({ to, label, icon: Icon }) => <NavLink key={to} to={'/admin/' + to}
        onClick={(event) => guardedNavigation(event, () => setDrawerOpen(false))}
        className={({ isActive }) => 'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors ' + (isActive ? 'bg-burnt font-bold text-white shadow-lg shadow-burnt/15' : 'text-cream/65 hover:bg-cream/5 hover:text-cream')}>
        <Icon className="h-4 w-4 shrink-0" /><span>{label}</span>
      </NavLink>)}
    </nav>
    <div className="border-t border-cream/10 p-3">
      <Link to="/" onClick={(event) => guardedNavigation(event, () => {})} className="mb-2 flex min-h-10 items-center gap-3 rounded-lg px-3 text-xs text-cream/55 hover:bg-cream/5 hover:text-cream"><ChevronLeft className="h-4 w-4" /> View public portfolio</Link>
      <div className="flex items-center gap-3 rounded-xl bg-chocolate-950/70 p-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-burnt/15 text-sm font-bold text-burnt">{(admin?.loginIdentifier || 'A').slice(0, 1).toUpperCase()}</span>
        <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{admin?.loginIdentifier}</p><p className="text-[10px] text-cream/40">Administrator</p></div>
        <button onClick={doLogout} disabled={saving} title="Log out" aria-label="Log out" className="rounded-lg p-2 text-cream/50 hover:bg-cream/10 hover:text-cream"><LogOut className="h-4 w-4" /></button>
      </div>
    </div>
  </div>;

  return <div className="min-h-screen bg-chocolate-950 text-cream lg:flex">
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-cream/10 bg-chocolate-900 lg:block">{sidebar}</aside>
    {drawerOpen && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Close navigation" onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-black/70" /><aside className="absolute inset-y-0 left-0 w-[min(86vw,310px)] border-r border-cream/10 bg-chocolate-900 shadow-2xl">{sidebar}</aside></div>}
    <div className="min-w-0 flex-1 lg:ml-64">
      <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-cream/10 bg-chocolate-950/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3"><button onClick={() => setDrawerOpen(true)} className="rounded-lg border border-cream/10 p-2 lg:hidden" aria-label="Open navigation"><Menu className="h-5 w-5" /></button>
          <div><p className="text-xs text-cream/40">Administration / <span className="text-cream/70">{sections.find((item) => location.pathname.endsWith('/' + item.to))?.label || 'Overview'}</span></p><h1 className="hidden text-sm font-bold sm:block">Manage your portfolio</h1></div>
        </div>
        {refreshingDraft ? <span role="status" className="hidden text-xs text-cream/50 md:inline">Syncing latest saved draft…</span> : draftRefreshError ? <button onClick={() => refreshDraft().catch(() => {})} className="hidden text-xs text-amber-100 hover:underline md:inline">Draft refresh failed · Retry</button> : <DraftStamp snapshot={snapshot} />}
        <div className="flex items-center gap-2 sm:hidden"><span className="h-2 w-2 rounded-full bg-amber-400"/><span className="text-xs text-amber-100">Draft</span></div>
      </header>
      <main className="relative mx-auto w-full max-w-[1500px] p-4 pb-12 sm:p-6 lg:p-8">
        {draftRefreshError && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/20 bg-amber-200/5 px-4 py-3 text-xs text-amber-100"><span>Could not refresh the latest saved draft. The last loaded values remain visible.</span><button onClick={() => refreshDraft().catch(() => {})} className="font-bold underline">Retry</button></div>}
        {renderedRoutes}
        {refreshingDraft && <div role="status" className="absolute inset-0 z-20 flex min-h-40 items-start justify-center bg-chocolate-950/90 pt-16 backdrop-blur-sm"><span className="inline-flex items-center gap-2 rounded-xl border border-cream/10 bg-chocolate-900 px-4 py-3 text-sm text-cream/75"><LoaderCircle className="h-4 w-4 animate-spin text-burnt"/>Loading latest saved draft…</span></div>}
      </main>
    </div>
    <Toast />
  </div>;
}
