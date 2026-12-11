import { env } from 'cloudflare:workers';
import { httpServerHandler } from 'cloudflare:node';
import { createApp } from './app.js';
import { IsolateRateLimitStore } from './middleware/isolateRateLimitStore.js';

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const config = {
  nodeEnv: 'production',
  isProduction: true,
  frontendOrigins: (env.FRONTEND_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean),
  sessionSecret: env.SESSION_SECRET || '',
  sessionTtlHours: parsePositiveInt(env.SESSION_TTL_HOURS, 8),
  cloudinaryCloudName: env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: env.CLOUDINARY_API_SECRET || '',
};

const app = createApp({
  config,
  rateLimitStoreFactory: () => new IsolateRateLimitStore(),
  // The Cloudflare edge supplies this visitor IP header; Express has no socket IP in Workers.
  workerClientIpHeader: 'CF-Connecting-IP',
});
app.listen(3000);

export default httpServerHandler({ port: 3000 });
