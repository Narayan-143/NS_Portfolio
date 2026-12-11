import React from 'react';
import { Award, BriefcaseBusiness, FolderKanban, GraduationCap, Wrench } from 'lucide-react';
import CollectionManager from '../components/CollectionManager';
import { certificationFields, educationFields, experienceFields, projectFields, skillFields } from '../modules';

const entries = {
  projects: {
    title: 'Projects', key: 'projectsData', icon: FolderKanban, fields: projectFields, summary: ['title', 'category'],
    description: 'Manage showcase content, links, technology lists, uploaded project images, featured status and display order.',
  },
  skills: {
    title: 'Skills', key: 'skillsData', icon: Wrench, fields: skillFields, summary: ['title', 'subtitle'],
    description: 'Manage categories and nested skill names/proficiency. Categories and skills can both be reordered.',
  },
  experience: {
    title: 'Experience', key: 'experienceData', icon: BriefcaseBusiness, fields: experienceFields, summary: ['role', 'company'],
    description: 'Manage roles, timelines, current status, achievements and technology lists.',
  },
  education: {
    title: 'Education', key: 'educationData', icon: GraduationCap, fields: educationFields, summary: ['degree', 'institution'],
    description: 'Manage degrees, fields of study, institutions, periods and academic status.',
  },
  certifications: {
    title: 'Certifications', key: 'certificationsData', icon: Award, fields: certificationFields, summary: ['title', 'issuer'],
    description: 'Manage credential details, issue dates, verification URLs and descriptions.',
  },
};

export default function CollectionPage({ section }) {
  const config = entries[section];
  return <CollectionManager title={config.title} dataKey={config.key} icon={config.icon} fields={config.fields}
    summaryFields={config.summary} description={config.description} />;
}
