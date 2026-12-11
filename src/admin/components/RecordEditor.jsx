import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useAdmin } from '../AdminContext';
import FormFields from './FormFields';
import { validateFields } from '../utils/validateForm';
import { mergeEditorRecord } from '../utils/editorForm';

function hasValue(value) {
  if (value == null || value === '') return false;
  if (Array.isArray(value)) return value.some(hasValue);
  if (typeof value === 'object') return Object.values(value).some(hasValue);
  return true;
}

export default function RecordEditor({ title, description, recordKey, fields, defaults = {}, transformContent, onSaved, saveLabel }) {
  const { content, snapshot, saving, saveContent, notify, setUnsavedChanges } = useAdmin();
  const defaultsForContent = typeof defaults === 'function' ? defaults(content || {}) : defaults;
  const source = mergeEditorRecord(defaultsForContent, content?.[recordKey], fields);
  const [form, setForm] = useState(() => structuredClone(source));
  const [dirty, setDirty] = useState(false);
  const dirtySource = 'record:' + recordKey;
  useEffect(() => {
    if (dirty) return;
    setForm(structuredClone(source));
    setDirty(false);
    setUnsavedChanges(false, dirtySource);
  }, [snapshot?._id, snapshot?.updatedAt, recordKey]);

  const change = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setDirty(true);
    setUnsavedChanges(true, dirtySource);
  };
  const save = async (event) => {
    event.preventDefault();
    if (!validateFields(fields, form, notify)) return;
    const nextContent = transformContent ? transformContent(content, form) : { ...content, [recordKey]: form };
    try {
      const updated = await saveContent(nextContent, 'Updated ' + title.toLowerCase());
      const savedContent = updated?.content || nextContent;
      const savedDefaults = typeof defaults === 'function' ? defaults(savedContent) : defaults;
      setForm(structuredClone(mergeEditorRecord(savedDefaults, savedContent?.[recordKey], fields)));
      setDirty(false); setUnsavedChanges(false, dirtySource);
      onSaved?.(updated);
    } catch { /* The user can retry without losing form input. */ }
  };
  return <section className="space-y-5">
    <div><h2 className="text-xl font-bold sm:text-2xl">{title}</h2><p className="mt-1 max-w-2xl text-sm text-cream/60">{description}</p></div>
    <form onSubmit={save} className="rounded-2xl border border-cream/10 bg-chocolate-900/70 p-4 sm:p-6">
      <FormFields fields={fields} value={form} onChange={change} />
      {!hasValue(form) && <p role="status" className="mt-4 rounded-lg border border-cream/10 bg-chocolate-950/50 px-3 py-2.5 text-xs text-cream/55">No saved values are present in this section yet. Add the values you want to store in the draft.</p>}
      {dirty && <p className="mt-4 text-xs text-amber-200/80">Unsaved form changes. Save them to update the draft.</p>}
      <div className="mt-6 flex justify-end"><button disabled={saving || !dirty} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-burnt px-5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Saving draft…' : saveLabel || 'Save changes to draft'}</button></div>
    </form>
  </section>;
}
