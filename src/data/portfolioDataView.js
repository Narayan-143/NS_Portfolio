import {
  certificationsData,
  educationData,
  experienceData,
  keyTraits,
  navLinks,
  personalInfo,
  projectsData,
  skillsData,
  techStackHighlights,
} from './portfolioData.js';

const sectionCopyKeys = [
  'aboutHeading', 'aboutIntro', 'heroTechnologyHeading',
  'projectsEyebrow', 'projectsHeading', 'projectsDescription',
  'skillsEyebrow', 'skillsHeading', 'skillsDescription',
  'experienceHeading', 'experienceDescription', 'educationHeading',
  'educationDescription', 'contactHeading', 'contactDescription',
];

const isCompleteHeroCardSet = (cards) => Array.isArray(cards) && cards.length === techStackHighlights.length &&
  cards.every((card) => card && typeof card.name === 'string' && card.name.trim() &&
    typeof card.category === 'string' && card.category.trim() &&
    typeof card.icon === 'string' && card.icon.trim());

export function resolveHeroTechnologyCards(heroCards, legacyHighlights) {
  if (isCompleteHeroCardSet(heroCards)) return heroCards;
  if (isCompleteHeroCardSet(legacyHighlights)) return legacyHighlights;
  return techStackHighlights;
}

export function createLocalPortfolioView({ dataStatus = 'loading', dataError = '' } = {}) {
  return {
    personalInfo: { ...personalInfo, socialLinks: personalInfo.socialLinks || {}, fullBio: personalInfo.fullBio || [] },
    navLinks,
    keyTraits,
    projectsData,
    skillsData,
    experienceData,
    educationData,
    certificationsData,
    techStackHighlights,
    heroTechnologyCards: techStackHighlights,
    about: { paragraphs: personalInfo.fullBio || [] },
    footer: {},
    contact: {},
    otherContent: {},
    assets: {
      portrait: { provider: 'local', resourceType: 'image', localPath: '/narayan-portrait.png' },
      resume: { provider: 'local', resourceType: 'document', localPath: personalInfo.resumeUrl || '/resume.pdf' },
    },
    contentMode: 'local',
    dataStatus,
    dataError,
    isPreview: false,
    isPublishedContent: false,
    contentText: (_key, fallback) => fallback,
  };
}

export function createPortfolioView(content, assets, { mode = 'public', dataStatus = 'published', dataError = '', version = null, publishedAt = null } = {}) {
  const source = content || {};
  const isPublishedContent = mode === 'public' && dataStatus === 'published';
  const otherContent = source.otherContent || {};
  const normalizedOtherContent = isPublishedContent
    ? { ...otherContent, ...Object.fromEntries(sectionCopyKeys.map((key) => [key, otherContent[key] ?? ''])) }
    : otherContent;
  const footer = source.footer || {};
  const normalizedFooter = isPublishedContent
    ? { ...footer, summary: footer.summary ?? '', availability: footer.availability ?? '', copyrightText: footer.copyrightText ?? `© ${new Date().getFullYear()} ${source.personalInfo?.name || ''}. All rights reserved.` }
    : footer;

  return {
    personalInfo: {
      ...(source.personalInfo || {}),
      socialLinks: source.personalInfo?.socialLinks || {},
      fullBio: source.personalInfo?.fullBio || [],
    },
    navLinks: Array.isArray(source.navLinks) ? source.navLinks : [],
    keyTraits: Array.isArray(source.keyTraits) ? source.keyTraits : [],
    projectsData: Array.isArray(source.projectsData) ? source.projectsData : [],
    skillsData: Array.isArray(source.skillsData) ? source.skillsData : [],
    experienceData: Array.isArray(source.experienceData) ? source.experienceData : [],
    educationData: Array.isArray(source.educationData) ? source.educationData : [],
    certificationsData: Array.isArray(source.certificationsData) ? source.certificationsData : [],
    techStackHighlights: Array.isArray(source.techStackHighlights) ? source.techStackHighlights : [],
    heroTechnologyCards: resolveHeroTechnologyCards(source.heroTechnologyCards, source.techStackHighlights),
    about: source.about || {},
    footer: normalizedFooter,
    contact: source.contact || {},
    otherContent: normalizedOtherContent,
    assets: assets || source.assets || {},
    contentMode: mode,
    dataStatus,
    dataError,
    version,
    publishedAt,
    isPreview: mode === 'preview',
    isPublishedContent,
    contentText: (key, fallback) => isPublishedContent ? normalizedOtherContent[key] : (normalizedOtherContent[key] || fallback),
  };
}

export function getPublicLoadMessage(dataStatus) {
  if (dataStatus === 'loading') return 'Loading the published portfolio. The saved portfolio remains visible.';
  if (dataStatus === 'unpublished') return 'No version has been published yet. Showing the existing local portfolio.';
  if (dataStatus === 'fallback-error') return 'Published content is unavailable. Showing the existing local portfolio.';
  return '';
}
