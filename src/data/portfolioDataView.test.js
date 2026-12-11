import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalPortfolioView, createPortfolioView, getPublicLoadMessage, resolveHeroTechnologyCards } from './portfolioDataView.js';
import { techStackHighlights } from './portfolioData.js';
import { resolveResumeHref } from './resumeUrl.js';

test('published mode uses only the returned snapshot and does not inherit local section data', () => {
  const view = createPortfolioView({
    personalInfo: { name: 'Published Name', role: 'Published role' },
    projectsData: [{ id: 'published-project', title: 'Published project' }],
    otherContent: {},
  }, { portrait: { secureUrl: 'https://media.example/portrait.png' } }, { mode: 'public', dataStatus: 'published' });
  assert.equal(view.personalInfo.name, 'Published Name');
  assert.deepEqual(view.projectsData, [{ id: 'published-project', title: 'Published project' }]);
  assert.deepEqual(view.skillsData, []);
  assert.equal(view.assets.portrait.secureUrl, 'https://media.example/portrait.png');
  assert.equal(view.isPublishedContent, true);
  assert.equal(view.isPreview, false);
  assert.equal(view.contentText('projectsHeading', 'local heading'), '');
});

test('local data is an explicit fallback while public content loads or has no publication', () => {
  const local = createLocalPortfolioView({ dataStatus: 'unpublished' });
  assert.equal(local.dataStatus, 'unpublished');
  assert.ok(local.projectsData.length > 0);
  assert.equal(local.isPublishedContent, false);
  assert.match(getPublicLoadMessage('unpublished'), /local portfolio/);
  assert.match(getPublicLoadMessage('loading'), /remains visible/);
});

test('draft preview mode remains separate from public published mode', () => {
  const view = createPortfolioView({ personalInfo: { name: 'Draft Name' }, projectsData: [] }, {}, { mode: 'preview', dataStatus: 'preview' });
  assert.equal(view.personalInfo.name, 'Draft Name');
  assert.equal(view.isPreview, true);
  assert.equal(view.isPublishedContent, false);
});

test('published snapshots with missing or incomplete Hero cards retain the original MERN card set', () => {
  for (const cards of [undefined, [], [{ name: 'MongoDB', category: 'Database', icon: 'Database' }]]) {
    const view = createPortfolioView({ heroTechnologyCards: cards }, {}, { mode: 'public', dataStatus: 'published' });
    assert.deepEqual(view.heroTechnologyCards, techStackHighlights);
    assert.equal(view.heroTechnologyCards.length, 4);
  }
});

test('complete Hero card content remains CMS-managed while using the original card presentation', () => {
  const editedCards = techStackHighlights.map((card, index) => ({ ...card, name: `Published technology ${index + 1}` }));
  assert.deepEqual(resolveHeroTechnologyCards(editedCards), editedCards);
});

test('published and draft views resolve resume URLs only from their own snapshots', () => {
  const published = createPortfolioView(
    { personalInfo: { resumeSource: 'external', resumeUrl: 'https://files.example/published.pdf' } },
    { resume: { provider: 'cloudinary', secureUrl: 'https://media.example/old-published.pdf' } },
    { mode: 'public', dataStatus: 'published' },
  );
  const draft = createPortfolioView(
    { personalInfo: { resumeSource: 'external', resumeUrl: 'https://files.example/draft.pdf' } },
    { resume: { provider: 'cloudinary', secureUrl: 'https://media.example/old-draft.pdf' } },
    { mode: 'preview', dataStatus: 'preview' },
  );
  assert.equal(resolveResumeHref(published.personalInfo, published.assets.resume), 'https://files.example/published.pdf');
  assert.equal(resolveResumeHref(draft.personalInfo, draft.assets.resume), 'https://files.example/draft.pdf');
  assert.notEqual(resolveResumeHref(published.personalInfo, published.assets.resume), resolveResumeHref(draft.personalInfo, draft.assets.resume));
});
