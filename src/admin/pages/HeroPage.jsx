import React, { useEffect, useState } from 'react';
import { Cpu, Save, Trash2 } from 'lucide-react';
import CollectionManager from '../components/CollectionManager';
import MediaUploadControl from '../components/MediaUploadControl';
import RecordEditor from '../components/RecordEditor';
import { technologyFields } from '../modules';
import { useAdmin } from '../AdminContext';
import ResumeConfigurationEditor from '../components/ResumeConfigurationEditor';

const DEFAULT_HERO_IMAGE = {
  provider: 'local', assetId: '', secureUrl: '', resourceType: 'image',
  altText: 'Portfolio profile portrait', localPath: '/narayan-portrait.png',
};

function HeroImageEditor() {
  const { content, snapshot, saving, saveContent, setUnsavedChanges } = useAdmin();
  const [form, setForm] = useState(() => ({ ...DEFAULT_HERO_IMAGE, ...(snapshot?.assets?.portrait || {}) }));
  const [dirty, setDirty] = useState(false);
  const source = 'asset:portrait';

  useEffect(() => {
    if (dirty) return;
    setForm({ ...DEFAULT_HERO_IMAGE, ...(snapshot?.assets?.portrait || {}) });
    setUnsavedChanges(false, source);
  }, [snapshot?._id, snapshot?.updatedAt, dirty, setUnsavedChanges]);

  const stageImage = (asset) => {
    setForm((current) => ({ ...current, ...asset, localPath: '' }));
    setDirty(true);
    setUnsavedChanges(true, source);
  };

  const removeImage = () => {
    setForm({ ...DEFAULT_HERO_IMAGE });
    setDirty(true);
    setUnsavedChanges(true, source);
  };

  const save = async (event) => {
    event.preventDefault();
    try {
      const updated = await saveContent(content, 'Updated Hero image', { portrait: form });
      setForm({ ...DEFAULT_HERO_IMAGE, ...(updated?.assets?.portrait || form) });
      setDirty(false);
      setUnsavedChanges(false, source);
    } catch { /* Keep the selected image available for retry. */ }
  };

  const preview = form.secureUrl || form.localPath || DEFAULT_HERO_IMAGE.localPath;
  return <form onSubmit={save} className="rounded-2xl border border-cream/10 bg-chocolate-900/70 p-4 sm:p-6">
    <div className="mb-4"><h3 className="font-bold">Hero image</h3><p className="mt-1 text-xs text-cream/50">This uses the shared profile portrait asset. Uploads are saved to the draft and appear publicly after publishing.</p></div>
    <MediaUploadControl kind="portrait" onUploaded={stageImage} />
    {preview && <div className="mt-4 rounded-xl border border-cream/10 bg-chocolate-950 p-3"><p className="mb-2 text-[11px] text-cream/45">Current Hero image preview</p><img src={preview} alt={form.altText || 'Hero image'} className="max-h-72 max-w-full rounded-lg object-contain" onError={(event) => { event.currentTarget.style.display = 'none'; }} /></div>}
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-cream/45">Remove restores the existing local portrait fallback. Uploaded Cloudinary files are retained.</p><button type="button" onClick={removeImage} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-cream/15 px-3 text-xs font-semibold hover:border-rose-300/40 hover:text-rose-100"><Trash2 className="h-4 w-4"/>Remove custom image</button></div>
    {dirty && <p className="mt-3 text-xs text-amber-100/80">Unsaved Hero image change.</p>}
    <div className="mt-5 flex justify-end"><button disabled={saving || !dirty} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-burnt px-4 text-sm font-bold disabled:opacity-50"><Save className="h-4 w-4"/>{saving ? 'Saving…' : 'Save image to draft'}</button></div>
  </form>;
}

const blankTech = () => ({ name: '', category: '', icon: '' });
const makeFields = technologyFields.map((field) => ({ ...field }));

export default function HeroPage() {
  return <div className="space-y-8">
    <RecordEditor title="Hero heading and introduction" description="Edit the name, role, badge and short introduction shown near the top of the portfolio." recordKey="personalInfo" fields={[
      { name: 'firstName', label: 'First name', required: true },
      { name: 'lastName', label: 'Last name', required: true },
      { name: 'monogram', label: 'Monogram' },
      { name: 'role', label: 'Professional role', required: true },
      { name: 'badge', label: 'Badge' },
      { name: 'shortBio', label: 'Introduction', type: 'textarea', wide: true, required: true },
    ]} />
    <HeroImageEditor />
    <CollectionManager title="Hero technology cards" description="Manage the four technology labels and categories shown with the original Hero card presentation." dataKey="heroTechnologyCards" fields={makeFields} summaryFields={['name', 'category']} icon={Cpu} createItem={blankTech} />
    <CollectionManager title="Technology highlights" description="Manage the existing techStackHighlights dataset export for future rendering compatibility." dataKey="techStackHighlights" fields={makeFields} summaryFields={['name', 'category']} icon={Cpu} createItem={blankTech} />
    <ResumeConfigurationEditor />
  </div>;
}
