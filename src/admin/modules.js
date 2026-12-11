export const personalFields = [
  { name: 'name', label: 'Full name', required: true },
  { name: 'firstName', label: 'First name', required: true },
  { name: 'lastName', label: 'Last name', required: true },
  { name: 'monogram', label: 'Monogram' },
  { name: 'role', label: 'Professional role', required: true },
  { name: 'badge', label: 'Professional badge' },
  { name: 'shortBio', label: 'Short biography', type: 'textarea', wide: true, required: true },
  { name: 'fullBio', label: 'Full biography paragraphs', type: 'list', help: 'Each row is one paragraph; order is preserved.' },
  { name: 'location', label: 'Location' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'availability', label: 'Availability' },
  { name: 'socialLinks', label: 'Social links', type: 'object', fields: [
    { name: 'github', label: 'GitHub URL', type: 'url' },
    { name: 'linkedin', label: 'LinkedIn URL', type: 'url' },
    { name: 'twitter', label: 'Twitter / X URL', type: 'url' },
    { name: 'leetcode', label: 'LeetCode URL', type: 'url' },
  ] },
];

export const traitFields = [
  { name: 'title', label: 'Trait title', required: true },
  { name: 'desc', label: 'Description', type: 'textarea', required: true },
  { name: 'icon', label: 'Lucide icon name', type: 'select', options: ['Layers', 'Database', 'ShieldCheck', 'Sparkles'] },
];

export const technologyFields = [
  { name: 'name', label: 'Technology name', required: true },
  { name: 'category', label: 'Category', required: true },
  { name: 'icon', label: 'Lucide icon name', type: 'select', options: ['Database', 'Server', 'Atom', 'Cpu'] },
];

export const projectFields = [
  { name: 'id', label: 'Project ID', required: true, help: 'Stable identifier retained for existing local fallback thumbnails.' },
  { name: 'title', label: 'Title', required: true },
  { name: 'subtitle', label: 'Subtitle' },
  { name: 'badge', label: 'Badge' },
  { name: 'category', label: 'Category' },
  { name: 'domainTag', label: 'Domain tag' },
  { name: 'description', label: 'Description', type: 'textarea', required: true },
  { name: 'cardTechPills', label: 'Card technology pills', type: 'list' },
  { name: 'cardTechRemaining', label: 'Remaining technologies label', placeholder: 'e.g. +3 more' },
  { name: 'modalOverview', label: 'Modal overview', type: 'textarea', wide: true },
  { name: 'features', label: 'Features', type: 'list' },
  { name: 'technologies', label: 'Full technologies', type: 'list' },
  { name: 'githubUrl', label: 'GitHub URL', type: 'url' },
  { name: 'liveUrl', label: 'Live URL', type: 'url' },
  { name: 'featured', label: 'Featured project', type: 'boolean', checkboxLabel: 'Show as featured' },
];

export const skillFields = [
  { name: 'id', label: 'Category ID', required: true },
  { name: 'title', label: 'Category title', required: true },
  { name: 'subtitle', label: 'Subtitle' },
  { name: 'icon', label: 'Lucide icon name', type: 'select', options: ['Terminal', 'Layout', 'Server', 'Database', 'Brain', 'Smartphone', 'Wrench', 'Cloud', 'Binary', 'Cpu'], required: true },
  { name: 'skills', label: 'Skills in this category', type: 'objectList', fields: [
    { name: 'name', label: 'Skill name', required: true },
    { name: 'level', label: 'Proficiency', type: 'select', options: ['Beginner', 'Intermediate', 'Advanced'], required: true },
  ] },
];

export const experienceFields = [
  { name: 'id', label: 'Record ID', required: true },
  { name: 'role', label: 'Role', required: true },
  { name: 'company', label: 'Company', required: true },
  { name: 'location', label: 'Location' },
  { name: 'period', label: 'Period', required: true },
  { name: 'isCurrent', label: 'Current role', type: 'boolean', checkboxLabel: 'This is my current role' },
  { name: 'type', label: 'Employment type' },
  { name: 'description', label: 'Description', type: 'textarea', wide: true },
  { name: 'focusHeader', label: 'Focus heading' },
  { name: 'achievements', label: 'Achievements', type: 'list' },
  { name: 'technologies', label: 'Technologies', type: 'list' },
];

export const educationFields = [
  { name: 'id', label: 'Record ID', required: true },
  { name: 'degree', label: 'Degree', required: true },
  { name: 'field', label: 'Field of study', required: true },
  { name: 'institution', label: 'Institution', required: true },
  { name: 'affiliation', label: 'Affiliation / board' },
  { name: 'location', label: 'Location' },
  { name: 'period', label: 'Period' },
  { name: 'status', label: 'Status' },
  { name: 'isCurrent', label: 'Currently studying', type: 'boolean', checkboxLabel: 'Currently pursuing' },
  { name: 'grade', label: 'Grade / result' },
];

export const certificationFields = [
  { name: 'id', label: 'Record ID', required: true },
  { name: 'title', label: 'Certification title', required: true },
  { name: 'issuer', label: 'Issuer', required: true },
  { name: 'date', label: 'Issue date' },
  { name: 'credentialUrl', label: 'Credential URL', type: 'url' },
  { name: 'description', label: 'Description', type: 'textarea', wide: true },
];

export const navigationFields = [
  { name: 'name', label: 'Navigation label', required: true },
  { name: 'href', label: 'Section anchor', required: true, help: 'Use the existing section anchor, e.g. #projects.' },
];
