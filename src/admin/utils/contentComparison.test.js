import test from 'node:test';
import assert from 'node:assert/strict';
import { comparePortfolioSnapshots, getChangedComparisonGroups, getComparisonTotals } from './contentComparison.js';

test('comparison aligns nested collection fields and marks additions, removals, and modifications', () => {
  const groups = comparePortfolioSnapshots(
    { version: 3, content: {
      personalInfo: { role: 'Developer' },
      projectsData: [{ id: 'crm', title: 'Old CRM', features: ['Search'] }, { id: 'removed', title: 'Removed project' }],
      skillsData: [{ id: 'frontend', title: 'Frontend', skills: [{ name: 'React', level: 'Intermediate' }] }],
    } },
    { version: 4, content: {
      personalInfo: { role: 'Senior Developer' },
      projectsData: [{ id: 'crm', title: 'New CRM', features: ['Search', 'Exports'] }, { id: 'new', title: 'New project' }],
      skillsData: [{ id: 'frontend', title: 'Frontend', skills: [{ name: 'React', level: 'Advanced' }] }],
    } },
  );
  const rows = groups.flatMap((group) => group.rows);
  assert.ok(rows.some((row) => row.label.endsWith('Role') && row.status === 'modified'));
  assert.ok(rows.some((row) => row.label.toLowerCase().includes('crm') && row.label.endsWith('Title') && row.status === 'modified'));
  assert.ok(rows.some((row) => row.label.toLowerCase().includes('removed') && row.status === 'removed'));
  assert.ok(rows.some((row) => row.label.toLowerCase().includes('new') && row.status === 'added'));
  assert.ok(rows.some((row) => row.label.includes('React') && row.label.endsWith('Level') && row.before === 'Intermediate' && row.after === 'Advanced'));
  assert.deepEqual(getComparisonTotals(groups), { added: 2, removed: 2, modified: 4 });
});

test('first-publication comparison keeps the current draft visible without inventing a previous version', () => {
  const groups = comparePortfolioSnapshots(null, {
    version: 0,
    content: { personalInfo: { name: 'Draft profile' }, projectsData: [{ id: 'one', title: 'Current project' }] },
  });
  const rows = groups.flatMap((group) => group.rows);
  assert.ok(rows.length > 0);
  assert.ok(rows.every((row) => row.before === '—' && row.status === 'added'));
  assert.ok(rows.some((row) => row.after === 'Draft profile'));
});

test('media references participate in the side-by-side comparison', () => {
  const groups = comparePortfolioSnapshots(
    { assets: { portrait: { secureUrl: 'https://media.example/old.png' } } },
    { assets: { portrait: { secureUrl: 'https://media.example/new.png' } } },
  );
  assert.ok(groups.find((group) => group.section === 'Media assets').rows.some((row) => row.status === 'modified'));
});

test('comparison view omits unchanged fields and returns no rows when snapshots match', () => {
  const previous = { content: { personalInfo: { role: 'Developer', email: 'a@example.com' } } };
  const changed = { content: { personalInfo: { role: 'Senior Developer', email: 'a@example.com' } } };
  const groups = getChangedComparisonGroups(comparePortfolioSnapshots(previous, changed));
  assert.equal(groups.flatMap((group) => group.rows).length, 1);
  assert.equal(groups[0].rows[0].label.endsWith('Role'), true);
  assert.deepEqual(getChangedComparisonGroups(comparePortfolioSnapshots(previous, previous)), []);
});
