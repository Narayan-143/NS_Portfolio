import React, { useEffect, useState } from 'react';
import { PanelsTopLeft, Save } from 'lucide-react';
import { useAdmin } from '../AdminContext';
import CollectionManager from '../components/CollectionManager';
import FormFields from '../components/FormFields';
import RecordEditor from '../components/RecordEditor';
import MediaUploadControl from '../components/MediaUploadControl';
import { navigationFields } from '../modules';
import { validateFields } from '../utils/validateForm';

function FooterEditor() {
  const { content, snapshot, saveContent, saving, notify, setUnsavedChanges } = useAdmin();
  const footerFromContent = (currentContent) => ({
    ...(currentContent?.footer || {}),
    socialLinks: { ...(currentContent?.personalInfo?.socialLinks || {}), ...(currentContent?.footer?.socialLinks || {}) },
    availability: currentContent?.footer?.availability ?? currentContent?.personalInfo?.availability ?? '',
  });
  const source = footerFromContent(content);
  const [form, setForm] = useState(() => structuredClone(source));
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (dirty) return;
    setForm(structuredClone(footerFromContent(content)));
    setDirty(false); setUnsavedChanges(false, 'footer');
  }, [snapshot?._id, snapshot?.updatedAt]);
  const change = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setDirty(true); setUnsavedChanges(true, 'footer'); };
  const save = async (event) => {
    event.preventDefault();
    if (!validateFields([
      { name: 'socialLinks', type: 'object', fields: [
        { name: 'github', label: 'GitHub URL', type: 'url' },
        { name: 'linkedin', label: 'LinkedIn URL', type: 'url' },
        { name: 'twitter', label: 'Twitter / X URL', type: 'url' },
        { name: 'leetcode', label: 'LeetCode URL', type: 'url' },
      ] },
    ], form, notify)) return;
    try {
      const updated = await saveContent({ ...content, footer: form }, 'Updated footer content');
      const savedContent = updated?.content || { ...content, footer: form };
      setForm(structuredClone(footerFromContent(savedContent)));
      setDirty(false); setUnsavedChanges(false, 'footer');
    } catch { /* Retain the edited values and allow retry. */ }
  };
  return <form onSubmit={save} className="rounded-2xl border border-cream/10 bg-chocolate-900/70 p-4 sm:p-6">
    <h3 className="mb-1 font-bold">Footer content</h3><p className="mb-5 text-xs text-cream/50">Existing footer copy, availability and social links are initialized from the current portfolio. Editable values are stored in the draft.</p>
    <FormFields fields={[
      { name: 'summary', label: 'Footer summary', type: 'textarea', wide: true },
      { name: 'availability', label: 'Availability text', type: 'textarea', wide: true },
      { name: 'copyrightText', label: 'Copyright text' },
      { name: 'copyrightYear', label: 'Copyright year' },
      { name: 'socialLinks', label: 'Footer social links', type: 'object', fields: [
        { name: 'github', label: 'GitHub URL', type: 'url' },
        { name: 'linkedin', label: 'LinkedIn URL', type: 'url' },
        { name: 'twitter', label: 'Twitter / X URL', type: 'url' },
        { name: 'leetcode', label: 'LeetCode URL', type: 'url' },
      ] },
    ]} value={form} onChange={change} />
    {dirty && <p className="mt-4 text-xs text-amber-100/80">Unsaved footer edits.</p>}
    <div className="mt-5 flex justify-end"><button disabled={saving || !dirty} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-burnt px-4 text-sm font-bold disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Saving…' : 'Save footer to draft'}</button></div>
  </form>;
}

function PortraitAssetEditor() {
  const assetKey = 'portrait';
  const title = 'Profile portrait';
  const resourceType = 'image';
  const { content, snapshot, saving, saveContent, setUnsavedChanges } = useAdmin();
  const fallbackPath = '/narayan-portrait.png';
  const savedAsset = snapshot?.assets?.[assetKey]
    ? { provider: 'local', assetId: '', secureUrl: '', resourceType, altText: '', ...snapshot.assets[assetKey], localPath: snapshot.assets[assetKey].localPath || fallbackPath }
    : { provider: 'local', assetId: '', secureUrl: '', resourceType, altText: '', localPath: fallbackPath };
  const [form, setForm] = useState(() => structuredClone(savedAsset));
  const [dirty, setDirty] = useState(false);
  const dirtySource = 'asset:' + assetKey;
  useEffect(() => {
    if (dirty) return;
    const current = snapshot?.assets?.[assetKey] || {};
    setForm(structuredClone({ provider: 'local', assetId: '', secureUrl: '', resourceType, altText: '', ...current, localPath: current.localPath || fallbackPath }));
    setDirty(false); setUnsavedChanges(false, dirtySource);
  }, [snapshot?._id, snapshot?.updatedAt, assetKey]);
  const change = (name, value) => { setForm((current) => ({ ...current, [name]: value })); setDirty(true); setUnsavedChanges(true, dirtySource); };
  const uploadComplete = (asset) => {
    setForm((current) => ({ ...current, ...asset, localPath: '' }));
    setDirty(true); setUnsavedChanges(true, dirtySource);
  };
  const save = async (event) => {
    event.preventDefault();
    try {
      const updated = await saveContent(content, 'Updated ' + title.toLowerCase() + ' reference', { [assetKey]: form });
      const savedAsset = updated?.assets?.[assetKey] || form;
      setForm(structuredClone({ provider: 'local', assetId: '', secureUrl: '', resourceType, altText: '', ...savedAsset, localPath: savedAsset.localPath || fallbackPath }));
      setDirty(false); setUnsavedChanges(false, dirtySource);
    } catch { /* Keep input for retry. */ }
  };
  const preview = form.secureUrl || form.localPath;
  return <form onSubmit={save} className="rounded-2xl border border-cream/10 bg-chocolate-900/70 p-4 sm:p-6">
    <div className="mb-4"><h3 className="font-bold">{title}</h3><p className="mt-1 text-xs text-cream/50">The uploaded Cloudinary portrait becomes part of the draft when you save; publish the draft to use it publicly.</p></div>
    <MediaUploadControl kind={assetKey} onUploaded={uploadComplete} />
    <FormFields value={form} onChange={change} fields={[{ name: 'altText', label: 'Alternative text', wide: true }]} />
    {preview && <div className="mt-4 rounded-xl border border-cream/10 bg-chocolate-950 p-3"><p className="mb-2 text-[11px] text-cream/45">Image preview</p><img src={preview} alt={form.altText || title} className="max-h-64 max-w-full rounded-lg object-contain" onError={(event) => { event.currentTarget.style.display = 'none'; }} /></div>}
    {dirty && <p className="mt-4 text-xs text-amber-100/80">Unsaved asset reference changes.</p>}
    <div className="mt-5 flex justify-end"><button disabled={saving || !dirty} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-burnt px-4 text-sm font-bold disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Saving…' : 'Save reference to draft'}</button></div>
  </form>;
}

export default function SettingsPage() {
  return <div className="space-y-8">
    <div><h2 className="text-xl font-bold sm:text-2xl">Footer, navigation & assets</h2><p className="mt-1 text-sm text-cream/60">Manage initialized footer copy, section navigation, and profile portrait. Resume settings are in the Hero editor.</p></div>
    <FooterEditor />
    <CollectionManager title="Navigation links" description="Labels, section anchors and ordering for portfolio navigation." dataKey="navLinks" fields={navigationFields} summaryFields={['name', 'href']} icon={PanelsTopLeft} />
    <PortraitAssetEditor />
    <RecordEditor title="Other visible section copy" description="Manage the visitor-facing section headings and descriptions. Published values appear on the public portfolio after you publish the draft." recordKey="otherContent" defaults={{}} fields={[
      { name: 'aboutHeading', label: 'About heading', type: 'textarea', wide: true },
      { name: 'aboutIntro', label: 'About introduction', type: 'textarea', wide: true },
      { name: 'projectsEyebrow', label: 'Projects eyebrow label' },
      { name: 'projectsHeading', label: 'Projects heading' },
      { name: 'projectsDescription', label: 'Projects description', type: 'textarea', wide: true },
      { name: 'projectFilterLabels', label: 'Project filter labels', type: 'list' },
      { name: 'skillsEyebrow', label: 'Skills eyebrow label' },
      { name: 'skillsHeading', label: 'Skills heading' },
      { name: 'skillsDescription', label: 'Skills description', type: 'textarea', wide: true },
      { name: 'experienceHeading', label: 'Experience heading' },
      { name: 'experienceDescription', label: 'Experience description', type: 'textarea', wide: true },
      { name: 'educationHeading', label: 'Education heading' },
      { name: 'educationDescription', label: 'Education description', type: 'textarea', wide: true },
      { name: 'contactHeading', label: 'Contact heading' },
      { name: 'contactDescription', label: 'Contact description', type: 'textarea', wide: true },
    ]} />
  </div>;
}
