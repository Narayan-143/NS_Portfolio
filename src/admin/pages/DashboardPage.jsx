import React from 'react';
import { Link } from 'react-router-dom';
import { Award, BriefcaseBusiness, CalendarDays, ChevronRight, CircleUserRound, FolderKanban, GraduationCap, Lightbulb, Sparkles } from 'lucide-react';
import { useAdmin } from '../AdminContext';

const modules = [
  { key: 'projectsData', label: 'Projects', to: '/admin/projects', icon: FolderKanban, color: 'text-orange-200' },
  { key: 'skillsData', label: 'Skills', to: '/admin/skills', icon: Lightbulb, color: 'text-amber-200' },
  { key: 'experienceData', label: 'Experience records', to: '/admin/experience', icon: BriefcaseBusiness, color: 'text-emerald-200' },
  { key: 'certificationsData', label: 'Certifications', to: '/admin/certifications', icon: Award, color: 'text-cyan-200' },
  { key: 'educationData', label: 'Education records', to: '/admin/education', icon: GraduationCap, color: 'text-violet-200' },
];

export default function DashboardPage() {
  const { admin, content, snapshot, loadingDraft, refreshingDraft, refreshDraft } = useAdmin();
  const counts = modules.map((item) => {
    const entries = Array.isArray(content?.[item.key]) ? content[item.key] : [];
    const count = item.key === 'skillsData'
      ? entries.reduce((total, category) => total + (Array.isArray(category.skills) ? category.skills.length : 0), 0)
      : entries.length;
    return { ...item, count };
  });
  const populated = Boolean(content && (
    Object.keys(content.personalInfo || {}).length ||
    (content.about?.paragraphs || []).length ||
    (content.keyTraits || []).length ||
    (content.heroTechnologyCards || []).length ||
    (content.techStackHighlights || []).length ||
    (content.navLinks || []).length ||
    Object.keys(content.footer || {}).length ||
    Object.keys(content.contact || {}).length ||
    Object.keys(content.otherContent || {}).length ||
    Boolean(content.availability) ||
    counts.some((item) => item.count > 0)
  ));
  const isEmpty = !populated;
  const savedDate = snapshot?.updatedAt ? new Date(snapshot.updatedAt).toLocaleString() : 'Not saved yet';
  return <div className="space-y-7">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-mono uppercase tracking-[.2em] text-burnt">Workspace</p><h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">Welcome back</h2><p className="mt-1 text-sm text-cream/55">Signed in as {admin?.loginIdentifier}</p></div><button onClick={() => refreshDraft().catch(() => {})} disabled={loadingDraft || refreshingDraft} className="min-h-10 rounded-lg border border-cream/15 px-3 text-xs font-semibold hover:border-burnt/50 disabled:opacity-50">{loadingDraft || refreshingDraft ? 'Refreshing…' : 'Refresh draft'}</button></div>
    {isEmpty && <div className="rounded-2xl border border-amber-300/20 bg-amber-200/5 p-4 sm:p-5"><div className="flex gap-3"><Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-200"/><div><h3 className="text-sm font-bold">Your database draft is empty</h3><p className="mt-1 text-sm leading-relaxed text-cream/60">The existing public portfolio remains as it is. No content was copied into MongoDB automatically. Add your portfolio content through the section editors, then preview and publish it from Publishing.</p></div></div></div>}
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {counts.map(({ key, label, count, icon: Icon, color, to }) => <Link key={key} to={to} className="group rounded-2xl border border-cream/10 bg-chocolate-900/65 p-5 transition hover:-translate-y-0.5 hover:border-burnt/40"><div className="flex items-center justify-between"><span className={'rounded-xl bg-chocolate-950 p-2.5 ' + color}><Icon className="h-5 w-5"/></span><ChevronRight className="h-4 w-4 text-cream/30 transition group-hover:translate-x-1 group-hover:text-burnt"/></div><p className="mt-5 text-3xl font-extrabold">{count}</p><p className="mt-1 text-sm text-cream/55">{label}</p></Link>)}
    </div>
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.2fr_.8fr]">
      <section className="rounded-2xl border border-cream/10 bg-chocolate-900/65 p-5 sm:p-6"><div className="mb-4 flex items-center gap-2"><CalendarDays className="h-4 w-4 text-burnt"/><h3 className="font-bold">Draft status</h3></div><div className="flex flex-wrap gap-3"><span className="rounded-full border border-amber-300/20 bg-amber-200/10 px-3 py-1.5 text-xs font-semibold text-amber-100">{snapshot?.status || 'Draft'}</span><span className="rounded-full border border-cream/10 px-3 py-1.5 text-xs text-cream/55">Last saved: {savedDate}</span><span className="rounded-full border border-cream/10 px-3 py-1.5 text-xs text-cream/55">Draft base version: {snapshot?.version ?? '—'}</span></div><p className="mt-4 text-xs leading-relaxed text-cream/45">Edits remain private until manually published. Review the draft and its version history in publishing management.</p><Link to="/admin/publishing" className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-burnt px-4 text-xs font-bold">Open publishing</Link></section>
      <section className="rounded-2xl border border-cream/10 bg-chocolate-900/65 p-5 sm:p-6"><h3 className="mb-4 font-bold">Quick management</h3><div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1">{[{ label: 'Personal information', to: '/admin/personal-info', icon: CircleUserRound }, { label: 'About section', to: '/admin/about', icon: Sparkles }, { label: 'Contact details', to: '/admin/contact', icon: CircleUserRound }, { label: 'Footer & navigation', to: '/admin/settings', icon: ChevronRight }].map(({ label, to, icon: Icon }) => <Link key={to} to={to} className="flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm text-cream/65 hover:bg-cream/5 hover:text-cream"><Icon className="h-4 w-4 text-burnt"/>{label}<ChevronRight className="ml-auto h-4 w-4"/></Link>)}</div></section>
    </div>
    <p className="text-center text-[11px] text-cream/30">Counts reflect saved database draft records.</p>
  </div>;
}
