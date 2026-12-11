import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import PortfolioSnapshot from '../src/models/PortfolioSnapshot.js';
import { toPlainObject } from '../src/utils/toPlainObject.js';
import { validatePublishContent } from '../src/validators/portfolio.js';

const validContent = () => ({
  personalInfo: { name: 'Test Profile' },
  about: { paragraphs: ['A short bio'] },
  navLinks: [], heroTechnologyCards: [], keyTraits: [], techStackHighlights: [],
  projectsData: [], skillsData: [], experienceData: [], educationData: [],
  certificationsData: [], contact: {}, footer: {}, otherContent: {},
});

function snapshotWithAssets(assets = {}) {
  return new PortfolioSnapshot({ status: 'draft', version: 0, content: validContent(), assets });
}

function assertNoMongooseInternals(value) {
  if (Array.isArray(value)) return value.forEach(assertNoMongooseInternals);
  if (!value || typeof value !== 'object') return;
  for (const key of Object.keys(value)) {
    assert.ok(!['$__', '$isNew', '_doc', 'schema', '$__parent'].includes(key), `unexpected Mongoose key ${key}`);
    assertNoMongooseInternals(value[key]);
  }
}

test('converts a Mongoose portrait subdocument and validates its legitimate fields', () => {
  const document = snapshotWithAssets({ portrait: { provider: 'cloudinary', secureUrl: 'https://media.example/portrait.png', resourceType: 'image' } });
  assert.equal(typeof document.assets.portrait.toObject, 'function');
  const plainAssets = toPlainObject(document.assets);
  const result = validatePublishContent(toPlainObject(document.content), plainAssets);
  assert.equal(result.success, true);
  assert.equal(result.data.assets.portrait.secureUrl, 'https://media.example/portrait.png');
  assertNoMongooseInternals(plainAssets);
  assert.equal(typeof document.assets.portrait.toObject, 'function', 'conversion must not mutate the Mongoose source');
});

test('converts a Mongoose resume subdocument without changing optional fields', () => {
  const document = snapshotWithAssets({ resume: { provider: 'cloudinary', secureUrl: 'https://media.example/resume.pdf', resourceType: 'document', format: 'pdf', bytes: 1200 } });
  const plainAssets = toPlainObject(document.assets);
  const result = validatePublishContent(toPlainObject(document.content), plainAssets);
  assert.equal(result.success, true);
  assert.equal(result.data.assets.resume.format, 'pdf');
  assert.equal(result.data.assets.portrait.provider, 'local');
  assertNoMongooseInternals(plainAssets);
});

test('converts portrait and resume subdocuments together', () => {
  const document = snapshotWithAssets({
    portrait: { provider: 'cloudinary', secureUrl: 'https://media.example/portrait.png', resourceType: 'image' },
    resume: { provider: 'cloudinary', secureUrl: 'https://media.example/resume.pdf', resourceType: 'document' },
  });
  const plainAssets = toPlainObject(document.assets);
  assert.equal(validatePublishContent(toPlainObject(document.content), plainAssets).success, true);
  assertNoMongooseInternals(plainAssets);
});

test('recursively converts nested Mongoose documents, arrays, and populated document values', () => {
  const nestedSchema = new mongoose.Schema({ value: String, inner: { label: String } }, { minimize: false });
  const nestedModel = mongoose.model('PortfolioPlainConversionNested', nestedSchema);
  const populatedLike = new nestedModel({ value: 'nested value', inner: { label: 'nested label' } });
  const content = { groups: [{ items: [populatedLike] }] };
  const converted = toPlainObject(content);
  assert.deepEqual(converted, { groups: [{ items: [{ _id: populatedLike._id.toHexString(), value: 'nested value', inner: { label: 'nested label' } }] }] });
  assertNoMongooseInternals(converted);
  assert.equal(typeof populatedLike.toObject, 'function');
});

test('nested Mongoose documents in portfolio arrays still pass the existing strict portfolio validator', () => {
  const rowSchema = new mongoose.Schema({ id: String, title: String, description: String, features: [String] }, { minimize: false });
  const collectionSchema = new mongoose.Schema({ projectsData: [rowSchema] }, { strict: false, minimize: false });
  const CollectionFixture = mongoose.model('PortfolioPlainConversionCollection', collectionSchema);
  const nestedContent = new CollectionFixture({
    ...validContent(),
    projectsData: [{ id: 'project-one', title: 'Nested project', description: 'Valid project', features: ['Nested feature'] }],
  });
  const plain = toPlainObject(nestedContent);
  const result = validatePublishContent(plain, {});
  assert.equal(result.success, true);
  assert.equal(result.data.content.projectsData[0].title, 'Nested project');
  assert.equal(result.data.content.projectsData[0].features[0], 'Nested feature');
  assertNoMongooseInternals(plain);
});

test('copies already-plain values while preserving null and optional fields', () => {
  const plain = { personalInfo: { name: 'Plain profile', phone: null }, projectsData: [], assets: { portrait: null } };
  const converted = toPlainObject(plain);
  assert.deepEqual(converted, plain);
  assert.notEqual(converted, plain);
  assert.notEqual(converted.personalInfo, plain.personalInfo);
  const validation = validatePublishContent({ ...validContent(), personalInfo: plain.personalInfo }, {});
  assert.equal(validation.success, true);
  assert.equal(validation.data.content.personalInfo.phone, null);
});

test('strict validation still rejects invalid portfolio values after conversion', () => {
  const invalid = { ...validContent(), personalInfo: { name: '' } };
  const result = validatePublishContent(toPlainObject(invalid), {});
  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path.join('.') === 'personalInfo.name'));
  const invalidAsset = validatePublishContent(toPlainObject(validContent()), toPlainObject({ portrait: null }));
  assert.equal(invalidAsset.success, false);
  assert.ok(invalidAsset.error.issues.some((issue) => issue.path.join('.') === 'portrait'));
});
