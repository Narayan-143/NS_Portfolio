import React from 'react';
import { Mail } from 'lucide-react';
import RecordEditor from '../components/RecordEditor';

const fields = [
  { name: 'email', label: 'Public email', type: 'email' },
  { name: 'phone', label: 'Public phone', type: 'tel' },
  { name: 'location', label: 'Location' },
  { name: 'availability', label: 'Availability message', type: 'textarea', wide: true },
  { name: 'socialLinks', label: 'Social profiles', type: 'object', fields: [
    { name: 'github', label: 'GitHub URL', type: 'url' },
    { name: 'linkedin', label: 'LinkedIn URL', type: 'url' },
    { name: 'twitter', label: 'Twitter / X URL', type: 'url' },
    { name: 'leetcode', label: 'LeetCode URL', type: 'url' },
  ] },
  { name: 'otherSocialLinks', label: 'Other social profiles', type: 'objectList', fields: [
    { name: 'name', label: 'Platform name', required: true }, { name: 'url', label: 'URL', type: 'url', required: true },
  ] },
];

function syncContact(content, form) {
  const personalInfo = {
    ...(content.personalInfo || {}),
    email: form.email || '', phone: form.phone || '', location: form.location || '',
    availability: form.availability || '', socialLinks: form.socialLinks || {},
  };
  return {
    ...content, contact: form, personalInfo, availability: form.availability || '',
    footer: { ...(content.footer || {}), availability: form.availability || '', socialLinks: form.socialLinks || {} },
  };
}

export default function ContactPage() {
  return <div className="space-y-4">
    <div className="flex items-center gap-3"><span className="rounded-xl border border-burnt/25 bg-burnt/10 p-2.5 text-burnt"><Mail className="h-5 w-5"/></span><div><h2 className="text-xl font-bold sm:text-2xl">Contact information</h2><p className="mt-1 text-sm text-cream/60">These are public contact links and profile details. The existing EmailJS delivery configuration is not changed.</p></div></div>
    <RecordEditor title="Public contact details" description="Email, phone, location, availability, and social links. Saves both the contact settings and compatible personalInfo fields." recordKey="contact" fields={fields} defaults={(content) => ({
      email: content.personalInfo?.email || '', phone: content.personalInfo?.phone || '',
      location: content.personalInfo?.location || '', availability: content.personalInfo?.availability || '',
      socialLinks: content.personalInfo?.socialLinks || {}, otherSocialLinks: [],
    })} transformContent={syncContact} />
    <div className="rounded-xl border border-cream/10 bg-chocolate-900/50 p-4 text-xs leading-relaxed text-cream/50">Changing these content values does not configure EmailJS service, template, or public key. Contact form delivery remains the existing frontend integration.</div>
  </div>;
}
