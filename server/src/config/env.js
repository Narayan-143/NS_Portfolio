import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

const serverEnvPath = fileURLToPath(new URL('../../.env', import.meta.url));
dotenv.config({ path: serverEnvPath });

const parsePositiveInt = (value, fallback, name) => {
  const parsed = Number.parseInt(value ?? '', 10);
  if (!Number.isInteger(parsed) || parsed <= 0) return fallback;
  return parsed;
};

function validateOptionalHttpsUrl(value, variableName, { allowPath = true } = {}) {
  if (!value) return '';
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error(`${variableName} must be a valid HTTPS URL.`); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash || (!allowPath && parsed.pathname !== '/')) {
    throw new Error(`${variableName} must be an HTTPS URL without credentials, query parameters, or a fragment.`);
  }
  return parsed.toString().replace(/\/$/, '');
}

export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const frontendOrigins = (env.FRONTEND_ORIGIN || 'http://localhost:3000')
    .split(',').map((origin) => origin.trim()).filter(Boolean);
  const sessionSecret = env.SESSION_SECRET || '';

  if (nodeEnv === 'production' && sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters in production.');
  }
  if (sessionSecret && sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters.');
  }

  return {
    nodeEnv,
    port: parsePositiveInt(env.PORT, 4000, 'PORT'),
    mongoUri: env.MONGODB_URI || '',
    cloudinaryCloudName: env.CLOUDINARY_CLOUD_NAME || '',
    cloudinaryApiKey: env.CLOUDINARY_API_KEY || '',
    cloudinaryApiSecret: env.CLOUDINARY_API_SECRET || '',
    sessionSecret,
    adminEmail: env.ADMIN_EMAIL || '',
    frontendOrigins,
    sessionTtlHours: parsePositiveInt(env.SESSION_TTL_HOURS, 8, 'SESSION_TTL_HOURS'),
    isProduction: nodeEnv === 'production',
    vercelDeployHookUrl: validateOptionalHttpsUrl(env.VERCEL_DEPLOY_HOOK_URL || '', 'VERCEL_DEPLOY_HOOK_URL'),
    vercelProductionUrl: validateOptionalHttpsUrl(env.VERCEL_PRODUCTION_URL || '', 'VERCEL_PRODUCTION_URL', { allowPath: false }),
  };
}

export function assertRuntimeConfig(config) {
  const missing = [];
  if (!config.mongoUri) missing.push('MONGODB_URI');
  else if (!/^mongodb(?:\+srv)?:\/\/\S+$/i.test(config.mongoUri)) missing.push('MONGODB_URI (invalid MongoDB URI format)');
  if (!config.sessionSecret || config.sessionSecret.length < 32) missing.push('SESSION_SECRET (at least 32 characters)');
  if (missing.length) throw new Error(`Missing or invalid backend configuration: ${missing.join(', ')}.`);
}
