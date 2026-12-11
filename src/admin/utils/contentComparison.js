const sectionNames = {
  personalInfo: 'Personal information',
  about: 'About',
  navLinks: 'Navigation',
  heroTechnologyCards: 'Hero technology',
  keyTraits: 'Highlights',
  techStackHighlights: 'Technology highlights',
  projectsData: 'Projects',
  skillsData: 'Skills',
  experienceData: 'Experience',
  educationData: 'Education',
  certificationsData: 'Certifications',
  contact: 'Contact',
  footer: 'Footer',
  availability: 'Availability',
  otherContent: 'Section copy',
  assets: 'Media assets',
};

const humanize = (value) => String(value)
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  .replace(/[_-]+/g, ' ')
  .replace(/^./, (letter) => letter.toUpperCase());

function itemIdentity(item, index) {
  if (item && typeof item === 'object' && !Array.isArray(item)) {
    const stable = item.id ?? item.name ?? item.title ?? item.role ?? item.degree ?? item.issuer ?? item.href;
    if (stable != null && String(stable).trim()) return String(stable);
  }
  return `Item ${index + 1}`;
}

function flatten(value, path, output) {
  if (value === undefined) return;
  if (Array.isArray(value)) {
    if (!value.length) { output.set(path.join('\u0000'), { path, value: [] }); return; }
    if (value.every((item) => item == null || ['string', 'number', 'boolean'].includes(typeof item))) {
      output.set(path.join('\u0000'), { path, value });
      return;
    }
    value.forEach((item, index) => flatten(item, [...path, itemIdentity(item, index)], output));
    return;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value);
    if (!entries.length) { output.set(path.join('\u0000'), { path, value: {} }); return; }
    for (const [key, child] of entries) flatten(child, [...path, key], output);
    return;
  }
  output.set(path.join('\u0000'), { path, value });
}

function flattenSnapshot(content = {}, assets = {}) {
  const output = new Map();
  for (const [key, value] of Object.entries(content || {})) flatten(value, [key], output);
  if (assets && Object.keys(assets).length) flatten(assets, ['assets'], output);
  return output;
}

function formatPath(path) {
  const [section, ...parts] = path;
  return [sectionNames[section] || humanize(section), ...parts.map(humanize)].join(' › ');
}

function formatValue(value) {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length ? value.map(String).join(', ') : '(empty list)';
  if (typeof value === 'object') return Object.keys(value).length ? `${Object.keys(value).length} fields` : '(empty object)';
  return String(value);
}

export function comparePortfolioSnapshots(previous, current) {
  const before = flattenSnapshot(previous?.content, previous?.assets);
  const after = flattenSnapshot(current?.content, current?.assets);
  const paths = new Map();
  for (const [key, entry] of before) paths.set(key, entry.path);
  for (const [key, entry] of after) paths.set(key, entry.path);

  const groups = new Map();
  for (const [key, path] of paths) {
    const beforeValue = before.get(key)?.value;
    const afterValue = after.get(key)?.value;
    const hasBefore = before.has(key);
    const hasAfter = after.has(key);
    const status = !hasBefore ? 'added' : !hasAfter ? 'removed' : JSON.stringify(beforeValue) !== JSON.stringify(afterValue) ? 'modified' : 'unchanged';
    const section = sectionNames[path[0]] || humanize(path[0]);
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push({
      key,
      label: formatPath(path),
      before: formatValue(beforeValue),
      after: formatValue(afterValue),
      status,
    });
  }

  return [...groups.entries()].map(([section, rows]) => ({ section, rows }));
}

export function getComparisonTotals(groups) {
  return (groups || []).flatMap((group) => group.rows).reduce((totals, row) => {
    if (row.status !== 'unchanged') totals[row.status] += 1;
    return totals;
  }, { added: 0, removed: 0, modified: 0 });
}

export function getChangedComparisonGroups(groups) {
  return (groups || []).map((group) => ({
    ...group,
    rows: group.rows.filter((row) => row.status !== 'unchanged'),
  })).filter((group) => group.rows.length > 0);
}
