import { randomUUID } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { ApiError } from '../utils/http.js';

export const MAX_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024;
export const MAX_RESUME_UPLOAD_BYTES = 5 * 1024 * 1024;

const uploadKinds = {
  portrait: { folder: 'portfolio/profile', resourceType: 'image', maxBytes: MAX_IMAGE_UPLOAD_BYTES, formats: ['image/jpeg', 'image/png', 'image/webp'], prefix: 'portrait' },
  project: { folder: 'portfolio/projects', resourceType: 'image', maxBytes: MAX_IMAGE_UPLOAD_BYTES, formats: ['image/jpeg', 'image/png', 'image/webp'], prefix: 'project' },
  resume: { folder: 'portfolio/resume', resourceType: 'raw', maxBytes: MAX_RESUME_UPLOAD_BYTES, formats: ['application/pdf'], prefix: 'resume' },
};

function sniffMimeType(buffer) {
  if (!Buffer.isBuffer(buffer)) return '';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (buffer.length >= 5 && buffer.toString('ascii', 0, 5) === '%PDF-') return 'application/pdf';
  return '';
}

export function createMediaService({ config, uploader = cloudinary.uploader, idFactory = randomUUID } = {}) {
  const credentials = [config?.cloudinaryCloudName, config?.cloudinaryApiKey, config?.cloudinaryApiSecret];
  const configured = credentials.every((value) => typeof value === 'string' && value.trim());
  if (configured && uploader === cloudinary.uploader) {
    cloudinary.config({
      cloud_name: config.cloudinaryCloudName,
      api_key: config.cloudinaryApiKey,
      api_secret: config.cloudinaryApiSecret,
      secure: true,
    });
  }

  async function upload(kind, file) {
    const spec = uploadKinds[kind];
    if (!spec) throw new ApiError(400, 'UPLOAD_KIND_UNSUPPORTED', 'Choose a profile image, project image, or resume upload.');
    if (!configured) throw new ApiError(503, 'CLOUDINARY_NOT_CONFIGURED', 'Cloudinary uploads are not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to server/.env.');
    if (!file?.buffer || !Buffer.isBuffer(file.buffer)) throw new ApiError(400, 'UPLOAD_FILE_REQUIRED', 'Choose a file to upload.');
    if (file.buffer.length > spec.maxBytes) {
      throw new ApiError(413, 'UPLOAD_FILE_TOO_LARGE', `This file exceeds the ${Math.floor(spec.maxBytes / (1024 * 1024))} MiB limit.`);
    }
    const detectedMime = sniffMimeType(file.buffer);
    if (!spec.formats.includes(detectedMime) || file.mimetype !== detectedMime) {
      throw new ApiError(415, 'UPLOAD_FILE_TYPE_UNSUPPORTED', 'The file content and MIME type must match a supported format.');
    }

    const publicId = `${spec.prefix}-${idFactory()}${kind === 'resume' ? '.pdf' : ''}`;
    const options = {
      folder: spec.folder,
      public_id: publicId,
      resource_type: spec.resourceType,
      overwrite: false,
      unique_filename: false,
      use_filename: false,
      invalidate: false,
    };
    let result;
    try {
      result = await new Promise((resolve, reject) => {
        const stream = uploader.upload_stream(options, (error, uploaded) => error ? reject(error) : resolve(uploaded));
        stream.end(file.buffer);
      });
    } catch {
      throw new ApiError(502, 'CLOUDINARY_UPLOAD_FAILED', 'Cloudinary could not complete the upload. Try again.');
    }
    if (!result?.secure_url || !result?.public_id) {
      throw new ApiError(502, 'CLOUDINARY_UPLOAD_FAILED', 'Cloudinary returned incomplete upload metadata. Try again.');
    }
    return {
      provider: 'cloudinary',
      assetId: result.public_id,
      secureUrl: result.secure_url,
      resourceType: kind === 'resume' ? 'document' : 'image',
      format: result.format || '',
      bytes: result.bytes || file.buffer.length,
    };
  }

  return { upload };
}

export { sniffMimeType };
