import test from 'node:test';
import assert from 'node:assert/strict';
import { buildResumeDraftUpdate } from './resumeDraft.js';

test('external selection normalizes Drive links and atomically marks the draft source external', () => {
  const result = buildResumeDraftUpdate(
    { personalInfo: { name: 'Portfolio owner', resumeSource: 'upload', resumeUrl: 'https://media.example/old.pdf' } },
    'external',
    { provider: 'cloudinary', secureUrl: 'https://media.example/old.pdf', resourceType: 'document' },
    'https://drive.google.com/file/d/drive-id/view?usp=sharing',
  );
  assert.equal(result.ok, true);
  assert.equal(result.href, 'https://drive.google.com/uc?export=download&id=drive-id');
  assert.equal(result.content.personalInfo.resumeSource, 'external');
  assert.equal(result.content.personalInfo.resumeUrl, result.href);
  assert.equal(result.assets.resume.provider, 'external');
  assert.equal(result.assets.resume.secureUrl, result.href);
  assert.equal(result.assets.resume.localPath, '');
});

test('Cloudinary upload selection replaces external URL configuration with the selected uploaded asset', () => {
  const result = buildResumeDraftUpdate(
    { personalInfo: { resumeSource: 'external', resumeUrl: 'https://files.example/old.pdf' } },
    'upload',
    { provider: 'cloudinary', assetId: 'resume-current', secureUrl: 'https://res.cloudinary.com/demo/raw/upload/resume.pdf' },
  );
  assert.equal(result.ok, true);
  assert.equal(result.content.personalInfo.resumeSource, 'upload');
  assert.equal(result.content.personalInfo.resumeUrl, 'https://res.cloudinary.com/demo/raw/upload/resume.pdf');
  assert.equal(result.assets.resume.secureUrl, result.href);
  assert.equal(result.assets.resume.provider, 'cloudinary');
});

test('invalid external URLs and upload mode without a Cloudinary asset are rejected', () => {
  assert.equal(buildResumeDraftUpdate({}, 'external', {}, 'javascript:alert(1)').ok, false);
  assert.equal(buildResumeDraftUpdate({}, 'upload', { provider: 'external', secureUrl: 'https://files.example/old.pdf' }).ok, false);
});
