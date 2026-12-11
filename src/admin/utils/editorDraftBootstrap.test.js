import test from 'node:test';
import assert from 'node:assert/strict';
import { createEditorDraftSeed, initializeEditorDraft, LOCAL_PORTFOLIO_SEED_VERSION } from './editorDraftBootstrap.js';
import { projectsData, personalInfo } from '../../data/portfolioData.js';
import { validateDraftUpdate } from '../../../server/src/validators/portfolio.js';
import { personalFields } from '../modules.js';

const emptySnapshot = () => ({
  status: 'draft', version: 0, changeNote: 'Initial editable draft', content: {
    personalInfo: {}, about: { paragraphs: [] }, navLinks: [], heroTechnologyCards: [],
    techStackHighlights: [], keyTraits: [], projectsData: [], skillsData: [], experienceData: [],
    educationData: [], certificationsData: [], contact: {}, footer: {}, availability: '', otherContent: {},
  },
});

test('initial CMS draft seed maps the existing portfolio datasets into editor fields', () => {
  const seed = createEditorDraftSeed();
  assert.equal(seed.personalInfo.name, personalInfo.name);
  assert.equal(Object.hasOwn(seed.personalInfo, 'stats'), false);
  assert.equal(personalFields.some(({ name }) => name === 'stats'), false);
  assert.deepEqual(seed.personalInfo.fullBio, seed.about.paragraphs);
  assert.equal(seed.projectsData.length, projectsData.length);
  assert.ok(seed.skillsData.length > 0 && seed.experienceData.length > 0);
  assert.ok(seed.educationData.length > 0 && seed.certificationsData.length > 0);
  assert.deepEqual(seed.navLinks[0], { name: 'Home', href: '#home' });
  assert.ok(seed.otherContent.aboutHeading && seed.otherContent.projectsDescription && seed.otherContent.contactDescription);
  assert.ok(seed.footer.summary && seed.footer.availability);
  assert.equal(validateDraftUpdate({ content: seed, changeNote: 'Initialized CMS draft from existing portfolio data' }).success, true);
});

test('initialization sends the full dataset and local asset references to the idempotent API', async () => {
  let calls = 0;
  const result = await initializeEditorDraft(async (content, assets, seedVersion) => {
    calls += 1;
    assert.equal(content.personalInfo.name, personalInfo.name);
    assert.equal(content.projectsData.length, projectsData.length);
    assert.equal(assets.portrait.localPath, '/narayan-portrait.png');
    assert.equal(assets.resume.localPath, '/resume.pdf');
    assert.equal(seedVersion, LOCAL_PORTFOLIO_SEED_VERSION);
    return { snapshot: { ...emptySnapshot(), content } };
  });
  assert.equal(calls, 1);
  assert.equal(result.content.projectsData.length, projectsData.length);
});
