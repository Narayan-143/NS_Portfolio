import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeDraftContent, mergeEditorRecord } from './editorForm.js';

test('editor initialization merges missing nested optional values without replacing saved values', () => {
  const defaults = { name: 'Example', socialLinks: { github: 'https://github.com/example', linkedin: 'https://linkedin.com/example' } };
  const saved = { name: 'Saved name', socialLinks: { github: '', twitter: 'https://x.com/example' } };
  const result = mergeEditorRecord(defaults, saved, [{ name: 'socialLinks', type: 'object' }]);
  assert.equal(result.name, 'Saved name');
  assert.equal(result.socialLinks.github, '');
  assert.equal(result.socialLinks.linkedin, 'https://linkedin.com/example');
  assert.equal(result.socialLinks.twitter, 'https://x.com/example');
  assert.equal(defaults.socialLinks.github, 'https://github.com/example');
});

test('editor initialization preserves unknown fields and existing empty arrays', () => {
  const saved = { optionalValue: '', existingArray: [], customField: { enabled: true } };
  const result = mergeEditorRecord({ optionalValue: 'default', existingArray: ['fallback'] }, saved, []);
  assert.deepEqual(result, saved);
});

test('saving a partial field change merges it into the complete saved snapshot', () => {
  const existing = {
    personalInfo: { name: 'Narayan', email: 'n@example.test', socialLinks: { github: 'https://github.com/n' } },
    projectsData: [{ id: 'one', title: 'Existing project' }], about: { paragraphs: ['Existing biography'] },
  };
  const result = mergeDraftContent(existing, { personalInfo: { email: 'updated@example.test', phone: undefined } });
  assert.deepEqual(result.personalInfo, { name: 'Narayan', email: 'updated@example.test', socialLinks: { github: 'https://github.com/n' } });
  assert.deepEqual(result.projectsData, existing.projectsData);
  assert.deepEqual(result.about, existing.about);
});
