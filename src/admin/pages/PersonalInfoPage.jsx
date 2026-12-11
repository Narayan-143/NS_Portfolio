import React from 'react';
import CollectionManager from '../components/CollectionManager';
import RecordEditor from '../components/RecordEditor';
import { personalFields } from '../modules';
import { CircleUserRound } from 'lucide-react';

export default function PersonalInfoPage() {
  return <div className="space-y-8">
    <div className="flex items-center gap-3"><span className="rounded-xl border border-burnt/25 bg-burnt/10 p-2.5 text-burnt"><CircleUserRound className="h-5 w-5"/></span><div><h2 className="text-xl font-bold sm:text-2xl">Personal information</h2><p className="mt-1 text-sm text-cream/60">Identity, biographies, contact details, and social profiles from the existing profile structure. Manage the resume source in the Hero editor.</p></div></div>
    <RecordEditor title="Profile details" description="These fields preserve the personalInfo object shape used by the current portfolio dataset. Biography paragraphs are kept synchronized with the About editor." recordKey="personalInfo" fields={personalFields} defaults={{ socialLinks: {}, fullBio: [] }} transformContent={(content, form) => ({ ...content, personalInfo: form, about: { ...(content.about || {}), paragraphs: form.fullBio || [] } })} />
  </div>;
}
