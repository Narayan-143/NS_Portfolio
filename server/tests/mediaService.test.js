import test from 'node:test';
import assert from 'node:assert/strict';
import { createMediaService, MAX_IMAGE_UPLOAD_BYTES, MAX_RESUME_UPLOAD_BYTES } from '../src/services/mediaService.js';

const config = { cloudinaryCloudName: 'cloud-test', cloudinaryApiKey: 'key-test', cloudinaryApiSecret: 'secret-test' };
const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
const pdf = Buffer.from('%PDF-1.7 test document');

test('media uploads use an allowlisted Cloudinary folder and server-generated asset ID', async () => {
  let capturedOptions;
  const uploader = {
    upload_stream(options, callback) {
      capturedOptions = options;
      return { end: (buffer) => callback(null, { secure_url: 'https://res.cloudinary.com/cloud-test/image/upload/project-id.png', public_id: `${options.folder}/${options.public_id}`, format: 'png', bytes: buffer.length }) };
    },
  };
  const service = createMediaService({ config, uploader, idFactory: () => 'generated-id' });
  const asset = await service.upload('project', { buffer: png, size: png.length, mimetype: 'image/png', originalname: '../../unsafe.png' });
  assert.equal(capturedOptions.folder, 'portfolio/projects');
  assert.equal(capturedOptions.public_id, 'project-generated-id');
  assert.equal(capturedOptions.overwrite, false);
  assert.equal(asset.provider, 'cloudinary');
  assert.equal(asset.assetId, 'portfolio/projects/project-generated-id');
  assert.equal(asset.resourceType, 'image');
  assert.equal(asset.format, 'png');
});

test('resume uploads use the raw Cloudinary resource type and document metadata', async () => {
  let capturedOptions;
  const uploader = {
    upload_stream(options, callback) {
      capturedOptions = options;
      return { end: (buffer) => callback(null, { secure_url: 'https://res.cloudinary.com/cloud-test/raw/upload/resume.pdf', public_id: `${options.folder}/${options.public_id}`, format: 'pdf', bytes: buffer.length }) };
    },
  };
  const service = createMediaService({ config, uploader, idFactory: () => 'resume-id' });
  const asset = await service.upload('resume', { buffer: pdf, mimetype: 'application/pdf' });
  assert.equal(capturedOptions.folder, 'portfolio/resume');
  assert.equal(capturedOptions.resource_type, 'raw');
  assert.equal(capturedOptions.public_id, 'resume-resume-id.pdf');
  assert.equal(asset.resourceType, 'document');
  assert.equal(asset.format, 'pdf');
});

test('media upload checks content signature, MIME agreement, and type-specific size limits', async () => {
  const service = createMediaService({ config, uploader: { upload_stream: () => { throw new Error('should not upload'); } } });
  await assert.rejects(service.upload('project', { buffer: Buffer.from('not an image'), mimetype: 'image/png' }), (error) => error.code === 'UPLOAD_FILE_TYPE_UNSUPPORTED');
  await assert.rejects(service.upload('project', { buffer: png, mimetype: 'image/jpeg' }), (error) => error.code === 'UPLOAD_FILE_TYPE_UNSUPPORTED');
  await assert.rejects(service.upload('resume', { buffer: png, mimetype: 'image/png' }), (error) => error.code === 'UPLOAD_FILE_TYPE_UNSUPPORTED');
  await assert.rejects(service.upload('portrait', { buffer: Buffer.alloc(MAX_IMAGE_UPLOAD_BYTES + 1), mimetype: 'image/png' }), (error) => error.status === 413);
  await assert.rejects(service.upload('resume', { buffer: Buffer.concat([pdf, Buffer.alloc(MAX_RESUME_UPLOAD_BYTES)]), mimetype: 'application/pdf' }), (error) => error.status === 413);
  await assert.rejects(service.upload('unknown', { buffer: png, mimetype: 'image/png' }), (error) => error.code === 'UPLOAD_KIND_UNSUPPORTED');
});

test('missing credentials fail only when an upload is attempted', async () => {
  const service = createMediaService({ config: {}, uploader: { upload_stream: () => { throw new Error('not configured'); } } });
  await assert.rejects(service.upload('portrait', { buffer: png, mimetype: 'image/png' }), (error) => error.status === 503 && error.code === 'CLOUDINARY_NOT_CONFIGURED');
});

test('Cloudinary failures return a safe retryable error', async () => {
  const service = createMediaService({
    config,
    uploader: { upload_stream: (_options, callback) => ({ end: () => callback(new Error('private provider response')) }) },
    idFactory: () => 'failure-id',
  });
  await assert.rejects(service.upload('portrait', { buffer: png, mimetype: 'image/png' }), (error) => error.status === 502 && error.code === 'CLOUDINARY_UPLOAD_FAILED' && !error.message.includes('private provider response'));
  assert.deepEqual(Object.keys(service), ['upload']);
});
