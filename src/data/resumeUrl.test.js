import test from 'node:test';
import assert from 'node:assert/strict';
import { getResumeSource, normalizeResumeUrl, resolveResumeHref } from './resumeUrl.js';

test('normalizes Google Drive file links to a stable download URL', () => {
  const result = normalizeResumeUrl('https://drive.google.com/file/d/abc123/view?usp=sharing');
  assert.equal(result.ok, true);
  assert.equal(result.url, 'https://drive.google.com/uc?export=download&id=abc123');
});

test('accepts HTTPS links, rejects unsafe schemes and Drive folders', () => {
  assert.equal(normalizeResumeUrl('https://files.example/resume.pdf').ok, true);
  assert.equal(normalizeResumeUrl('javascript:alert(1)').ok, false);
  assert.equal(normalizeResumeUrl('https://drive.google.com/drive/folders/abc').ok, false);
});

test('explicit external source takes precedence over stale uploaded asset', () => {
  assert.equal(resolveResumeHref(
    { resumeSource: 'external', resumeUrl: 'https://files.example/current.pdf' },
    { provider: 'cloudinary', secureUrl: 'https://media.example/old.pdf' },
  ), 'https://files.example/current.pdf');
});

test('legacy HTTPS profile URL beats an older Cloudinary URL, while explicit upload selection stays on the upload', () => {
  const oldAsset = { provider: 'cloudinary', secureUrl: 'https://media.example/old.pdf' };
  const updatedLegacyProfile = { resumeUrl: 'https://files.example/new.pdf' };
  assert.equal(getResumeSource(updatedLegacyProfile, oldAsset), 'external');
  assert.equal(resolveResumeHref(updatedLegacyProfile, oldAsset), 'https://files.example/new.pdf');
  assert.equal(resolveResumeHref({ resumeSource: 'upload', resumeUrl: 'https://files.example/stale.pdf' }, oldAsset), oldAsset.secureUrl);
});

test('invalid configured external URLs never fall through to the previous upload', () => {
  assert.equal(resolveResumeHref({ resumeSource: 'external', resumeUrl: 'javascript:alert(1)' }, { provider: 'cloudinary', secureUrl: 'https://media.example/old.pdf' }), '');
});

test('legacy uploads and local fallback remain available', () => {
  assert.equal(resolveResumeHref({}, { secureUrl: 'https://media.example/upload.pdf' }), 'https://media.example/upload.pdf');
  assert.equal(resolveResumeHref({}, {}), '/resume.pdf');
});
