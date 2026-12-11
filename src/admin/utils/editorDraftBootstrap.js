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
} from '../../data/portfolioData.js';

export const LOCAL_PORTFOLIO_SEED_VERSION = 3;

export function createEditorDraftSeed() {
  const profile = structuredClone(personalInfo);
  const profileLinks = structuredClone(profile.socialLinks || {});
  const paragraphs = structuredClone(profile.fullBio || []);
  return {
    personalInfo: profile,
    about: { paragraphs },
    navLinks: structuredClone(navLinks),
    heroTechnologyCards: structuredClone(techStackHighlights),
    techStackHighlights: structuredClone(techStackHighlights),
    keyTraits: structuredClone(keyTraits),
    projectsData: structuredClone(projectsData),
    skillsData: structuredClone(skillsData),
    experienceData: structuredClone(experienceData),
    educationData: structuredClone(educationData),
    certificationsData: structuredClone(certificationsData),
    contact: {
      email: profile.email || '',
      phone: profile.phone || '',
      location: profile.location || '',
      availability: profile.availability || '',
      socialLinks: profileLinks,
      otherSocialLinks: [],
    },
    footer: {
      summary: 'Passionate MERN Stack Developer building scalable applications, creating intuitive user experiences, and turning ideas into practical digital solutions.',
      availability: 'Available for New Roles & Select Projects',
      copyrightText: `© ${new Date().getFullYear()} ${profile.name}. All rights reserved.`,
      socialLinks: profileLinks,
    },
    availability: profile.availability || '',
    otherContent: {
      heroTechnologyHeading: 'Core MERN Technology Stack',
      aboutHeading: "Building Tomorrow's Web with MERN Excellence",
      aboutIntro: 'A dedicated software engineer bringing together technical rigor, intuitive UI engineering, and scalable backend services.',
      projectsEyebrow: 'Featured Works & Systems',
      projectsHeading: 'Crafted with Code & Purpose',
      projectsDescription: 'Production web applications, AI-assisted platforms, and end-to-end enterprise systems built with modern architecture.',
      skillsEyebrow: 'Technical Capabilities',
      skillsHeading: 'Skills & Tech Stack',
      skillsDescription: 'A comprehensive overview of programming languages, frameworks, cloud tooling, and computer science foundations across 9 technical domains.',
      experienceHeading: 'Work Experience',
      experienceDescription: 'Hands-on software development internships, full-stack enterprise builds, and production-level feature delivery.',
      educationHeading: 'Education & Certifications',
      educationHeading: 'Education & Certifications',
      educationDescription: 'Engineering foundations in Computer Science & IT, reinforced by verified industry credentials in AI prompt engineering, full-stack systems, and Cisco enterprise networking.',
      contactHeading: 'Let’s Build Something Remarkable',
      contactDescription: 'Have a project in mind, looking for a full-stack engineer, or simply want to connect? My inbox is always open.',
    },
  };
}

export function createEditorAssetSeed() {
  return {
    portrait: { provider: 'local', assetId: '', secureUrl: '', resourceType: 'image', altText: personalInfo.name + ' portrait', localPath: '/narayan-portrait.png' },
    resume: { provider: 'local', assetId: '', secureUrl: '', resourceType: 'document', altText: 'Resume PDF', localPath: personalInfo.resumeUrl || '/resume.pdf' },
  };
}

export async function initializeEditorDraft(initializeDraft) {
  const result = await initializeDraft(
    createEditorDraftSeed(),
    createEditorAssetSeed(),
    LOCAL_PORTFOLIO_SEED_VERSION,
  );
  return result.snapshot;
}
