import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { useAdmin } from '../AdminContext';
import FormFields from './FormFields';
import MediaUploadControl from './MediaUploadControl';
import { validateFields } from '../utils/validateForm';

const blankFrom = (fields) => Object.fromEntries(fields.map((field) => [
  field.name,
  field.type === 'boolean' ? false : field.type === 'list' || field.type === 'objectList' ? [] : '',
]));

function ConfirmDialog({ title, message, onCancel, onConfirm }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
    <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-md rounded-2xl border border-cream/15 bg-chocolate-900 p-6 shadow-2xl">
      <h3 id="confirm-title" className="text-lg font-bold">{title}</h3><p className="mt-2 text-sm text-cream/65">{message}</p>
      <div className="mt-6 flex justify-end gap-2"><button onClick={onCancel} className="rounded-lg border border-cream/15 px-4 py-2 text-sm">Cancel</button><button onClick={onConfirm} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold hover:bg-red-600">Delete</button></div>
    </div>
  </div>;
}

export default function CollectionManager({ title, description, dataKey, fields, summaryFields = [], icon: Icon, createItem, emptyMessage }) {
  const { content, saving, saveContent, notify, setUnsavedChanges } = useAdmin();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(null);
  const [deleteIndex, setDeleteIndex] = useState(null);
  const [dirty, setDirty] = useState(false);
  const dirtySource = 'collection:' + dataKey;
  const items = Array.isArray(content?.[dataKey]) ? content[dataKey] : [];
  const filtered = useMemo(() => items.map((item, index) => ({ item, index })).filter(({ item }) =>
    !search || JSON.stringify(item).toLowerCase().includes(search.toLowerCase())), [items, search]);

  const markDirty = () => { setDirty(true); setUnsavedChanges(true, dirtySource); };
  const startNew = () => {
    const item = createItem ? createItem() : blankFrom(fields);
    if (fields.some((field) => field.name === 'id') && !item.id) item.id = 'item-' + crypto.randomUUID().slice(0, 8);
    setEditing('new'); setForm(item); setDirty(false); setUnsavedChanges(false, dirtySource);
  };
  const startEdit = (index) => { setEditing(index); setForm(structuredClone(items[index])); setDirty(false); setUnsavedChanges(false, dirtySource); };
  const cancelEdit = () => {
    if (dirty && !window.confirm('Discard your unsaved form changes?')) return;
    setEditing(null); setForm(null); setDirty(false); setUnsavedChanges(false, dirtySource);
  };
  const changeField = (name, value) => { setForm((current) => ({ ...current, [name]: value })); markDirty(); };
  const validate = () => {
    return validateFields(fields, form, notify);
  };
  const saveItem = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    const nextItems = [...items];
    if (editing === 'new') nextItems.push(form);
    else nextItems[editing] = form;
    const next = { ...content, [dataKey]: nextItems };
    try {
      await saveContent(next, 'Edited ' + title.toLowerCase());
      setEditing(null); setForm(null); setDirty(false); setUnsavedChanges(false, dirtySource);
    } catch { /* Keep form contents available for retry. */ }
  };
  const deleteItem = async () => {
    const next = { ...content, [dataKey]: items.filter((_, index) => index !== deleteIndex) };
    try { await saveContent(next, 'Removed an item from ' + title.toLowerCase()); setDeleteIndex(null); }
    catch { setDeleteIndex(null); }
  };
  const moveItem = async (index, offset) => {
    const nextItems = [...items];
    const target = index + offset;
    if (target < 0 || target >= nextItems.length) return;
    [nextItems[index], nextItems[target]] = [nextItems[target], nextItems[index]];
    try { await saveContent({ ...content, [dataKey]: nextItems }, 'Reordered ' + title.toLowerCase()); }
    catch { /* Existing saved data is unchanged. */ }
  };
  const toggleFeatured = async (index) => {
    const nextItems = items.map((item, rowIndex) => rowIndex === index ? { ...item, featured: !item.featured } : item);
    try { await saveContent({ ...content, [dataKey]: nextItems }, 'Changed featured project'); }
    catch { /* Existing saved data is unchanged. */ }
  };

  return <section className="space-y-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        {Icon && <span className="mt-0.5 rounded-xl border border-burnt/25 bg-burnt/10 p-2.5 text-burnt"><Icon className="h-5 w-5" /></span>}
        <div><h2 className="text-xl font-bold sm:text-2xl">{title}</h2><p className="mt-1 max-w-2xl text-sm text-cream/60">{description}</p></div>
      </div>
      {!editing && <button onClick={startNew} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-burnt px-4 py-2.5 text-sm font-bold hover:bg-burnt-600"><Plus className="h-4 w-4" /> Add {title.replace(/s$/, '')}</button>}
    </div>

    {editing !== null && <form onSubmit={saveItem} className="rounded-2xl border border-burnt/30 bg-chocolate-900/80 p-4 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3"><div><h3 className="font-bold">{editing === 'new' ? 'Add new item' : 'Edit item'}</h3><p className="mt-1 text-xs text-cream/45">Changes are stored in the draft after you save.</p></div><button type="button" onClick={cancelEdit} aria-label="Close form" className="rounded-lg p-2 hover:bg-cream/10"><X className="h-4 w-4" /></button></div>
      <FormFields fields={fields} value={form} onChange={changeField} />
      {dataKey === 'projectsData' && <div className="mt-4 space-y-3">
        <MediaUploadControl kind="project" onUploaded={(asset) => { setForm((current) => ({ ...current, image: asset.secureUrl, imageAsset: asset })); markDirty(); }} />
        {(form.image || form.imageUrl) && <div className="rounded-xl border border-cream/10 bg-chocolate-950 p-3"><p className="mb-2 text-[11px] text-cream/45">Current project image preview</p><img src={form.image || form.imageUrl} alt={form.title || 'Project preview'} className="max-h-64 max-w-full rounded-lg object-contain" onError={(event) => { event.currentTarget.style.display = 'none'; }} /></div>}
      </div>}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={cancelEdit} className="min-h-11 rounded-lg border border-cream/15 px-4 text-sm font-semibold hover:bg-cream/5">Cancel</button><button disabled={saving} className="min-h-11 rounded-lg bg-burnt px-5 text-sm font-bold disabled:opacity-50">{saving ? 'Saving draft…' : 'Save to draft'}</button></div>
    </form>}

    {!editing && <div className="flex flex-col gap-3 sm:flex-row">
      <label className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/40" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={'Search ' + title.toLowerCase()} className="w-full rounded-xl border border-cream/10 bg-chocolate-900 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-burnt/60" /></label>
      <span className="inline-flex items-center rounded-xl border border-cream/10 bg-chocolate-900 px-3 text-xs text-cream/55">{items.length} saved {title.toLowerCase()}</span>
    </div>}

    {!editing && items.length === 0 && <div className="rounded-2xl border border-dashed border-cream/20 bg-chocolate-900/50 px-5 py-12 text-center"><p className="font-semibold">Nothing here yet</p><p className="mx-auto mt-2 max-w-md text-sm text-cream/55">{emptyMessage || 'No saved records are present in this draft section. Add a record when you are ready; public content remains unchanged until manual publishing.'}</p><button onClick={startNew} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-burnt px-4 text-sm font-bold"><Plus className="h-4 w-4" /> Add first item</button></div>}
    {!editing && items.length > 0 && filtered.length === 0 && <p className="rounded-xl border border-cream/10 p-8 text-center text-sm text-cream/55">No items match this search.</p>}
    {!editing && filtered.length > 0 && <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
      {filtered.map(({ item, index }) => <article key={item.id || index} className="rounded-2xl border border-cream/10 bg-chocolate-900/70 p-4 sm:p-5">
        <div className="flex gap-3">
          <div className="flex flex-col gap-1"><button disabled={index === 0 || saving} onClick={() => moveItem(index, -1)} aria-label="Move item up" className="rounded-md p-1.5 text-cream/50 hover:bg-cream/10 hover:text-cream disabled:opacity-20"><ArrowUp className="h-4 w-4" /></button><button disabled={index === items.length - 1 || saving} onClick={() => moveItem(index, 1)} aria-label="Move item down" className="rounded-md p-1.5 text-cream/50 hover:bg-cream/10 hover:text-cream disabled:opacity-20"><ArrowDown className="h-4 w-4" /></button></div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate font-bold">{summaryFields.map((key) => item?.[key]).filter(Boolean).join(' · ') || item.id || 'Untitled item'}</h3><p className="mt-1 line-clamp-2 break-words text-xs text-cream/50">{item.description || item.subtitle || item.subtitle || item.field || item.date || ''}</p></div>
              {dataKey === 'projectsData' && <button disabled={saving} onClick={() => toggleFeatured(index)} title="Toggle featured" className={'rounded-lg p-2 ' + (item.featured ? 'text-amber-300' : 'text-cream/35 hover:text-amber-200')}><Star className="h-4 w-4" fill={item.featured ? 'currentColor' : 'none'} /></button>}
            </div>
            {dataKey === 'projectsData' && item.image && <img src={item.image} alt={item.title || 'Project image'} className="mt-3 max-h-36 w-full rounded-lg border border-cream/10 object-cover object-top" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
            <div className="mt-4 flex flex-wrap items-center gap-2"><span className="rounded-full bg-chocolate-800 px-2.5 py-1 text-[10px] font-mono text-cream/55">Draft content</span>{summaryFields.includes('level') && <span className="text-xs text-cream/50">{item.level}</span>}
              <div className="ml-auto flex gap-1"><button onClick={() => startEdit(index)} aria-label="Edit item" className="rounded-lg border border-cream/10 p-2 hover:border-burnt/50 hover:text-burnt"><Edit3 className="h-4 w-4" /></button><button onClick={() => setDeleteIndex(index)} aria-label="Delete item" className="rounded-lg border border-cream/10 p-2 text-red-200/70 hover:border-red-400/40 hover:text-red-100"><Trash2 className="h-4 w-4" /></button></div>
            </div>
          </div>
        </div>
      </article>)}
    </div>}
    {deleteIndex !== null && <ConfirmDialog title="Delete this item?" message="This removes the item from the saved draft. The currently published portfolio is unaffected." onCancel={() => setDeleteIndex(null)} onConfirm={deleteItem} />}
  </section>;
}
