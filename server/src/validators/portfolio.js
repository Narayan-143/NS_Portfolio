import { z } from 'zod';

const text = z.string().max(20000);
const textList = z.array(text).max(500);
const record = z.record(z.string(), z.unknown());
const asset = z.object({
  provider: z.enum(['local', 'cloudinary', 'external']).optional(),
  assetId: z.string().max(500).optional(),
  secureUrl: z.string().max(2000).optional(),
  resourceType: z.enum(['image', 'raw', 'video', 'document', 'other']).optional(),
  altText: z.string().max(500).optional(),
  localPath: z.string().max(2000).optional(),
  format: z.string().max(20).optional(),
  bytes: z.number().int().min(0).optional(),
}).strict();

const profile = record;
const contentSchema = z.object({
  personalInfo: profile.optional(),
  about: z.object({ paragraphs: textList.optional() }).passthrough().optional(),
  navLinks: z.array(record).max(100).optional(),
  heroTechnologyCards: z.array(record).max(100).optional(),
  keyTraits: z.array(record).max(100).optional(),
  techStackHighlights: z.array(record).max(100).optional(),
  projectsData: z.array(record).max(500).optional(),
  skillsData: z.array(record).max(500).optional(),
  experienceData: z.array(record).max(500).optional(),
  educationData: z.array(record).max(500).optional(),
  certificationsData: z.array(record).max(500).optional(),
  contact: record.optional(),
  footer: record.optional(),
  availability: z.union([text, z.boolean()]).optional(),
  assets: z.object({ portrait: asset.optional(), resume: asset.optional() }).passthrough().optional(),
  otherContent: record.optional(),
}).passthrough();

const publishContentSchema = contentSchema.superRefine((content, ctx) => {
  const fullName = content.personalInfo?.name;
  if (typeof fullName !== 'string' || !fullName.trim()) {
    ctx.addIssue({ code: 'custom', path: ['personalInfo', 'name'], message: 'A full name is required before publishing.' });
  }

  const uniqueIds = (key) => {
    const rows = content[key];
    if (!Array.isArray(rows)) return;
    const seen = new Set();
    rows.forEach((row, index) => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        ctx.addIssue({ code: 'custom', path: [key, index], message: 'Each entry must be an object.' });
        return;
      }
      if (typeof row.id !== 'string' || !row.id.trim()) {
        ctx.addIssue({ code: 'custom', path: [key, index, 'id'], message: 'Each entry needs a stable ID.' });
      } else if (seen.has(row.id)) {
        ctx.addIssue({ code: 'custom', path: [key, index, 'id'], message: 'IDs must be unique within this section.' });
      } else seen.add(row.id);
    });
  };
  for (const key of ['projectsData', 'skillsData', 'experienceData', 'educationData', 'certificationsData']) uniqueIds(key);

  const requiredString = (row, key, path) => {
    if (typeof row?.[key] !== 'string' || !row[key].trim()) {
      ctx.addIssue({ code: 'custom', path: [...path, key], message: key + ' is required.' });
    }
  };
  for (const [key, fields] of Object.entries({
    projectsData: ['title', 'description'],
    skillsData: ['title'],
    experienceData: ['role', 'company', 'period'],
    educationData: ['degree', 'institution'],
    certificationsData: ['title', 'issuer'],
  })) {
    for (const [index, row] of (content[key] || []).entries()) {
      for (const field of fields) requiredString(row, field, [key, index]);
    }
  }
  for (const [index, category] of (content.skillsData || []).entries()) {
    if (!Array.isArray(category.skills)) {
      ctx.addIssue({ code: 'custom', path: ['skillsData', index, 'skills'], message: 'Skills must be an array.' });
      continue;
    }
    for (const [skillIndex, skill] of category.skills.entries()) {
      requiredString(skill, 'name', ['skillsData', index, 'skills', skillIndex]);
      if (!['Beginner', 'Intermediate', 'Advanced'].includes(skill?.level)) {
        ctx.addIssue({ code: 'custom', path: ['skillsData', index, 'skills', skillIndex, 'level'], message: 'Skill level must be Beginner, Intermediate, or Advanced.' });
      }
    }
  }
  for (const [index, project] of (content.projectsData || []).entries()) {
    for (const key of ['githubUrl', 'liveUrl']) {
      const value = project?.[key];
      if (value == null || value === '') continue;
      try {
        const parsed = new URL(value);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
      } catch {
        ctx.addIssue({ code: 'custom', path: ['projectsData', index, key], message: 'Project links must be valid http(s) URLs.' });
      }
    }
  }
});

export const draftUpdateSchema = z.object({
  content: contentSchema,
  assets: z.object({ portrait: asset.optional(), resume: asset.optional() }).passthrough().optional(),
  changeNote: z.string().trim().max(500).optional(),
}).strict();

export const draftInitializationSchema = z.object({
  content: contentSchema,
  assets: z.object({ portrait: asset.optional(), resume: asset.optional() }).passthrough().optional(),
  seedVersion: z.number().int().min(1).max(100).default(1),
}).strict();

export const publishRequestSchema = z.object({
  changeNote: z.string().trim().max(500).optional(),
}).strict();

export const rollbackRequestSchema = z.object({
  changeNote: z.string().trim().max(500).optional(),
}).strict();

export function validateDraftUpdate(payload) {
  return draftUpdateSchema.safeParse(payload);
}

export function validateDraftInitialization(payload) {
  return draftInitializationSchema.safeParse(payload);
}

export function validatePublishContent(content, assets = {}) {
  const contentResult = publishContentSchema.safeParse(content);
  if (!contentResult.success) return contentResult;
  const assetResult = z.object({
    portrait: asset.optional(),
    resume: asset.optional(),
  }).passthrough().safeParse(assets || {});
  if (!assetResult.success) return assetResult;
  return { success: true, data: { content: contentResult.data, assets: assetResult.data } };
}

export const emptyPortfolioContent = () => ({
  personalInfo: {}, about: { paragraphs: [] }, navLinks: [], heroTechnologyCards: [],
  techStackHighlights: [], keyTraits: [], projectsData: [], skillsData: [],
  experienceData: [], educationData: [], certificationsData: [],
  contact: {}, footer: {}, availability: '', otherContent: {},
});
