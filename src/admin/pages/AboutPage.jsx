import React from 'react';
import { Layers } from 'lucide-react';
import CollectionManager from '../components/CollectionManager';
import RecordEditor from '../components/RecordEditor';
import { traitFields } from '../modules';

export default function AboutPage() {
  return <div className="space-y-8">
    <RecordEditor title="About paragraphs" description="Edit the About biography. These paragraphs stay synchronized with personalInfo.fullBio for compatibility." recordKey="about" fields={[{ name: 'paragraphs', label: 'About paragraphs', type: 'list', help: 'Keep one paragraph per row; order is preserved.' }]} defaults={(content) => ({ paragraphs: content.personalInfo?.fullBio || [] })} transformContent={(content, form) => ({ ...content, about: form, personalInfo: { ...(content.personalInfo || {}), fullBio: form.paragraphs || [] } })} />
    <CollectionManager title="Key traits" description="Trait cards shown in the About section. Icon names must match the current Lucide icon map." dataKey="keyTraits" fields={traitFields} summaryFields={['title']} icon={Layers} />
  </div>;
}
