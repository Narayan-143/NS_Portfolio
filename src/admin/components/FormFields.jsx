import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';

const inputClass = 'w-full rounded-lg border border-cream/15 bg-chocolate-950/70 px-3.5 py-2.5 text-sm text-cream placeholder:text-cream/30 focus:border-burnt focus:outline-none focus:ring-2 focus:ring-burnt/20';
const labelClass = 'mb-1.5 block text-xs font-semibold text-cream/75';

function SingleInput({ field, value, onChange }) {
  if (field.type === 'textarea') {
    return <textarea rows={field.rows || 4} value={value ?? ''} onChange={(event) => onChange(event.target.value)} className={inputClass + ' resize-y'} placeholder={field.placeholder || ''} />;
  }
  if (field.type === 'select') {
    return <select value={value ?? ''} onChange={(event) => onChange(event.target.value)} className={inputClass}>
      <option value="">Select…</option>{field.options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>;
  }
  if (field.type === 'boolean') {
    return <label className="flex items-center gap-3 rounded-lg border border-cream/10 bg-chocolate-950/40 px-3.5 py-3">
      <input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 accent-burnt" />
      <span className="text-sm text-cream/80">{field.checkboxLabel || 'Enabled'}</span>
    </label>;
  }
  if (field.type === 'list') {
    const rows = Array.isArray(value) ? value : [];
    return <div className="space-y-2">
      {rows.map((row, index) => <div key={index} className="flex gap-2">
        <input value={row ?? ''} onChange={(event) => onChange(rows.map((item, rowIndex) => rowIndex === index ? event.target.value : item))} className={inputClass} />
        <button type="button" onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))} aria-label="Remove item" className="rounded-lg border border-red-400/20 px-3 text-red-200 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
      </div>)}
      <button type="button" onClick={() => onChange([...rows, ''])} className="inline-flex items-center gap-1.5 text-xs font-semibold text-burnt-300 hover:text-burnt"><Plus className="h-4 w-4" /> Add item</button>
    </div>;
  }
  if (field.type === 'objectList') {
    const rows = Array.isArray(value) ? value : [];
    const blank = Object.fromEntries(field.fields.map((subfield) => [subfield.name, subfield.type === 'boolean' ? false : '']));
    const updateRow = (index, name, nextValue) => onChange(rows.map((row, rowIndex) => rowIndex === index ? { ...row, [name]: nextValue } : row));
    return <div className="space-y-3">
      {rows.map((row, index) => <div key={index} className="rounded-xl border border-cream/10 bg-chocolate-950/40 p-3 sm:p-4">
        <div className="mb-3 flex items-center justify-between"><span className="text-xs font-mono text-cream/45">Entry {index + 1}</span>
          <div className="flex items-center gap-1"><button type="button" disabled={index === 0} aria-label="Move entry up" onClick={() => { const next = [...rows]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; onChange(next); }} className="rounded p-1 text-cream/50 hover:bg-cream/10 disabled:opacity-20"><ArrowUp className="h-3.5 w-3.5" /></button><button type="button" disabled={index === rows.length - 1} aria-label="Move entry down" onClick={() => { const next = [...rows]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; onChange(next); }} className="rounded p-1 text-cream/50 hover:bg-cream/10 disabled:opacity-20"><ArrowDown className="h-3.5 w-3.5" /></button><button type="button" onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))} className="inline-flex items-center gap-1 px-1 text-xs text-red-200 hover:text-red-100"><Trash2 className="h-3.5 w-3.5" /> Remove</button></div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {field.fields.map((subfield) => <div key={subfield.name} className={subfield.type === 'textarea' ? 'sm:col-span-2' : ''}>
            <label className={labelClass}>{subfield.label}{subfield.required && <span className="ml-1 text-burnt">*</span>}</label>
            <SingleInput field={subfield} value={row?.[subfield.name]} onChange={(nextValue) => updateRow(index, subfield.name, nextValue)} />
          </div>)}
        </div>
      </div>)}
      <button type="button" onClick={() => onChange([...rows, blank])} className="inline-flex items-center gap-1.5 text-xs font-semibold text-burnt-300 hover:text-burnt"><Plus className="h-4 w-4" /> Add entry</button>
    </div>;
  }
  if (field.type === 'object') {
    const objectValue = value && typeof value === 'object' ? value : {};
    return <div className="grid grid-cols-1 gap-3 rounded-xl border border-cream/10 bg-chocolate-950/40 p-3 sm:grid-cols-2">
      {field.fields.map((subfield) => <div key={subfield.name} className={subfield.type === 'textarea' ? 'sm:col-span-2' : ''}>
        <label className={labelClass}>{subfield.label}{subfield.required && <span className="ml-1 text-burnt">*</span>}</label>
        <SingleInput field={subfield} value={objectValue[subfield.name]} onChange={(nextValue) => onChange({ ...objectValue, [subfield.name]: nextValue })} />
      </div>)}
    </div>;
  }
  const type = ['email', 'number', 'date', 'tel'].includes(field.type) ? field.type : 'text';
  return <input type={type} min={field.min} max={field.max} value={value ?? ''} onChange={(event) => onChange(field.type === 'number' ? event.target.value : event.target.value)} className={inputClass} placeholder={field.placeholder || ''} />;
}

export default function FormFields({ fields, value, onChange }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    {fields.map((field) => <div key={field.name} className={field.wide || ['textarea', 'list', 'objectList', 'object'].includes(field.type) ? 'sm:col-span-2' : ''}>
      <label className={labelClass}>{field.label}{field.required && <span className="ml-1 text-burnt">*</span>}</label>
      <SingleInput field={field} value={value[field.name]} onChange={(nextValue) => onChange(field.name, nextValue)} />
      {field.help && <p className="mt-1.5 text-[11px] leading-relaxed text-cream/40">{field.help}</p>}
    </div>)}
  </div>;
}
