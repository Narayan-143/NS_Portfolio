import test from 'node:test';
import assert from 'node:assert/strict';
import { validateFields } from './validateForm.js';

const valid = (fields, value) => {
  const messages = [];
  const result = validateFields(fields, value, (message) => messages.push(message));
  return { result, messages };
};

test('draft form validation accepts required fields, local asset paths and supported URLs', () => {
  globalThis.window = { location: { origin: 'http://localhost:3000' } };
  const outcome = valid([
    { name: 'title', label: 'Title', required: true },
    { name: 'image', label: 'Image', type: 'url' },
  ], { title: 'Project', image: '/projects/example.png' });
  assert.equal(outcome.result, true);
  assert.deepEqual(outcome.messages, []);
  const invalidPath = valid([{ name: 'path', label: 'Path', type: 'path' }], { path: '//outside.example/file.pdf' });
  assert.equal(invalidPath.result, false);
});

test('draft form validation rejects empty required fields and unsafe URL protocols', () => {
  globalThis.window = { location: { origin: 'http://localhost:3000' } };
  const missing = valid([{ name: 'name', label: 'Name', required: true }], { name: '  ' });
  assert.equal(missing.result, false);
  assert.match(missing.messages[0], /Name is required/);
  const unsafe = valid([{ name: 'link', label: 'Link', type: 'url' }], { link: 'javascript:alert(1)' });
  assert.equal(unsafe.result, false);
  assert.match(unsafe.messages[0], /http\(s\) URL/);
});

test('draft form validation checks required fields in nested skills and social rows', () => {
  globalThis.window = { location: { origin: 'http://localhost:3000' } };
  const fields = [{ name: 'skills', label: 'Skills', type: 'objectList', fields: [
    { name: 'name', label: 'Skill', required: true },
    { name: 'level', label: 'Proficiency', type: 'select', options: ['Beginner', 'Intermediate', 'Advanced'], required: true },
  ] }];
  const invalid = valid(fields, { skills: [{ name: 'React', level: '' }] });
  assert.equal(invalid.result, false);
  assert.match(invalid.messages[0], /Proficiency is required/);
});
