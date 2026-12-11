import React from 'react';
import { comparePortfolioSnapshots, getChangedComparisonGroups, getComparisonTotals } from '../utils/contentComparison';

const statusClass = {
  added: 'border-emerald-300/25 bg-emerald-200/10 text-emerald-100',
  removed: 'border-rose-300/25 bg-rose-200/10 text-rose-100',
  modified: 'border-amber-300/25 bg-amber-200/10 text-amber-100',
};

function Side({ title, label, side, groups, emptyMessage }) {
  return <section className="min-w-0 overflow-hidden rounded-xl border border-cream/10 bg-chocolate-950/65">
    <header className="border-b border-cream/10 bg-chocolate-950 px-4 py-3"><h4 className="text-sm font-bold">{title}</h4><p className="mt-1 text-[11px] text-cream/45">{label}</p></header>
    {emptyMessage && <p className="m-4 rounded-lg border border-amber-200/20 bg-amber-100/5 p-3 text-xs leading-relaxed text-amber-100/80">{emptyMessage}</p>}
    <div className="max-h-[38rem] space-y-4 overflow-auto p-3 sm:p-4">
      {groups.map((group) => <div key={group.section}><h5 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-burnt-200">{group.section}</h5><dl className="space-y-2">
        {group.rows.map((row) => <div key={row.key} className="rounded-lg border border-cream/5 bg-chocolate-900/70 p-2.5"><dt className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-cream/70"><span className="break-words">{row.label}</span><span className={'rounded-full border px-1.5 py-0.5 text-[9px] uppercase tracking-wide ' + statusClass[row.status]}>{row.status}</span></dt><dd className="break-words text-xs leading-relaxed text-cream/85">{side === 'previous' ? row.before : row.after}</dd></div>)}
      </dl></div>)}
      {!groups.length && !emptyMessage && <p className="text-xs text-cream/50">No content.</p>}
    </div>
  </section>;
}

export default function ContentComparison({ previous, current, previousTitle = 'Previous Published Content', currentTitle = 'Current Draft Content', onClose }) {
  const groups = getChangedComparisonGroups(comparePortfolioSnapshots(previous, current));
  const totals = getComparisonTotals(groups);
  const firstPublication = !previous;
  const noChanges = !firstPublication && !totals.added && !totals.removed && !totals.modified;
  return <section className="rounded-2xl border border-cream/10 bg-chocolate-900/65 p-4 sm:p-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">Content comparison</h3><p className="mt-1 text-xs text-cream/50">Only added, removed, and modified fields are shown.</p></div><div className="flex items-center gap-3"><span className="text-[11px] text-cream/50">{totals.added} added · {totals.modified} modified · {totals.removed} removed</span>{onClose && <button type="button" onClick={onClose} className="text-xs text-cream/55 hover:text-cream">Close</button>}</div></div>
    {noChanges && <p className="mb-4 rounded-lg border border-emerald-300/20 bg-emerald-200/5 p-3 text-sm text-emerald-100">No changes detected between these snapshots.</p>}
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
      <Side title={previousTitle} label={previous ? `Published version ${previous.version ?? ''}` : 'No published version'} side="previous" groups={groups} emptyMessage={firstPublication ? 'There is no previous publication. This is the first publication comparison.' : ''}/>
      <Side title={currentTitle} label={current ? `Draft based on version ${current.version || 0}` : 'Snapshot unavailable'} side="current" groups={groups} emptyMessage={!current ? 'The selected snapshot content could not be loaded.' : ''}/>
    </div>
  </section>;
}
