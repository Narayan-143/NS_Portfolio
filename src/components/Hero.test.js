import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolve } from 'node:path';
import { createServer } from 'vite';

test('rendered Hero keeps the original MERN card design, motion, responsiveness, and snapshot image', async () => {
  const vite = await createServer({
    configFile: resolve('vite.config.js'),
    server: { middlewareMode: true },
    appType: 'custom',
  });
  try {
    const [{ default: Hero }, { PortfolioDataContext }, { createPortfolioView }, { techStackHighlights }] = await Promise.all([
      vite.ssrLoadModule('/src/components/Hero.jsx'),
      vite.ssrLoadModule('/src/data/PortfolioDataContext.jsx'),
      vite.ssrLoadModule('/src/data/portfolioDataView.js'),
      vite.ssrLoadModule('/src/data/portfolioData.js'),
    ]);
    const render = (view) => renderToStaticMarkup(React.createElement(
      PortfolioDataContext.Provider,
      { value: view },
      React.createElement(Hero),
    ));

    const published = createPortfolioView({
      personalInfo: { firstName: 'Published', lastName: 'Profile', role: 'Engineer', shortBio: 'Published bio', resumeSource: 'external', resumeUrl: 'https://files.example/published-resume.pdf' },
      heroTechnologyCards: [],
      otherContent: { heroTechnologyHeading: '' },
    }, { portrait: { secureUrl: 'https://media.example/published-portrait.png' }, resume: { provider: 'cloudinary', secureUrl: 'https://media.example/old-resume.pdf' } }, { mode: 'public', dataStatus: 'published' });
    const publishedHtml = render(published);

    for (const text of ['MongoDB', 'Express.js', 'React.js', 'Node.js']) assert.ok(publishedHtml.includes(text));
    for (const category of ['NoSQL Database', 'API Framework', 'Frontend UI', 'Runtime Engine']) assert.ok(publishedHtml.includes(category));
    for (const className of [
      'hover:border-emerald-500/50', 'hover:border-cream/40', 'hover:border-cyan-500/50',
      'hover:border-lime-500/50', 'group-hover:scale-110', 'animate-spin',
      'flex flex-wrap gap-3 sm:gap-4', 'text-4xl sm:text-6xl lg:text-7xl',
    ]) assert.ok(publishedHtml.includes(className), `rendered Hero should retain ${className}`);
    assert.ok(publishedHtml.includes('Core MERN Technology Stack'));
    assert.ok(publishedHtml.includes('https://media.example/published-portrait.png'));
    assert.ok(publishedHtml.includes('href="https://files.example/published-resume.pdf"'));
    assert.ok(!publishedHtml.includes('https://media.example/old-resume.pdf'));
    assert.ok(publishedHtml.includes('target="_blank"'));
    assert.ok(publishedHtml.includes('translateY(30px)'), 'the original Framer Motion entrance animation remains rendered');

    const completePublished = createPortfolioView({
      personalInfo: { firstName: 'Published', lastName: 'Profile', role: 'Engineer', shortBio: 'Published bio' },
      heroTechnologyCards: techStackHighlights,
    }, { portrait: { secureUrl: 'https://media.example/published-portrait.png' } }, { mode: 'public', dataStatus: 'published' });
    const completePublishedHtml = render(completePublished);
    for (const text of ['MongoDB', 'Express.js', 'React.js', 'Node.js', 'NoSQL Database', 'API Framework', 'Frontend UI', 'Runtime Engine']) {
      assert.ok(completePublishedHtml.includes(text));
    }
    assert.ok(completePublishedHtml.includes('hover:border-emerald-500/50'));
    assert.ok(completePublishedHtml.includes('hover:border-lime-500/50'));

    const draft = createPortfolioView({
      personalInfo: { firstName: 'Draft', lastName: 'Profile', role: 'Engineer', shortBio: 'Draft bio', resumeSource: 'external', resumeUrl: 'https://files.example/draft-resume.pdf' },
      heroTechnologyCards: [],
    }, { portrait: { secureUrl: 'https://media.example/draft-portrait.png' }, resume: { provider: 'cloudinary', secureUrl: 'https://media.example/old-resume.pdf' } }, { mode: 'preview', dataStatus: 'preview' });
    const draftHtml = render(draft);
    assert.ok(draftHtml.includes('https://media.example/draft-portrait.png'));
    assert.ok(!draftHtml.includes('https://media.example/published-portrait.png'));
    assert.ok(draftHtml.includes('href="https://files.example/draft-resume.pdf"'));
    assert.ok(!draftHtml.includes('https://files.example/published-resume.pdf'));
    assert.ok(draftHtml.includes('MongoDB') && draftHtml.includes('React.js'));
  } finally {
    await vite.close();
  }
});
