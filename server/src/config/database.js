import mongoose from 'mongoose';
import { createHash } from 'node:crypto';

let connectionAttempt = null;
let activeUriSignature = null;

function redactSensitiveText(value) {
  return String(value || '')
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>\])}]+/gi, '[MongoDB URI redacted]')
    .replace(/\b(password|passwd|pwd|username|user|secret|token)\s*[:=]\s*[^\s,;]+/gi, '$1=[redacted]')
    .slice(0, 600);
}

function collectConnectionErrors(error) {
  const found = [];
  const seen = new Set();
  const add = (item) => {
    if (!item || typeof item !== 'object' || seen.has(item)) return;
    seen.add(item);
    found.push(item);
    if (item.cause) add(item.cause);
    if (item.reason?.servers instanceof Map) {
      for (const server of item.reason.servers.values()) add(server.error);
    }
  };
  add(error);
  return found;
}

export function describeMongoConnectionFailure(error) {
  const chain = collectConnectionErrors(error);
  const codes = chain.map((item) => String(item.code || item.codeName || '')).filter(Boolean);
  const names = chain.map((item) => String(item.name || 'Error'));
  const messages = chain.map((item) => String(item.message || '')).filter(Boolean);
  const codeText = codes.join(' ');
  const messageText = messages.join(' ');
  let category = 'database_unavailable';
  if (codes.includes('MONGODB_URI_INVALID') || names.includes('MongoParseError') || codes.includes('ERR_INVALID_URL') || /MONGODB_URI.*invalid/i.test(messageText)) category = 'invalid_mongodb_uri';
  else if (codes.includes('MONGODB_URI_MISSING') || /MONGODB_URI.*not set|Missing or invalid backend configuration|SESSION_SECRET/i.test(messageText)) category = 'missing_environment_variable';
  else if (codes.includes('18') || codes.includes('AuthenticationFailed') || /authentication failed|bad auth/i.test(messageText)) category = 'authentication_failure';
  else if (/ENOTFOUND|EAI_AGAIN|ENODATA|ESERVFAIL|querySrv/i.test(codeText + ' ' + messageText)) category = 'dns_resolution_failure';
  else if (/ERR_SSL|TLS alert|SSL routines|certificate/i.test(codeText + ' ' + messageText)) category = 'tls_handshake_failure';
  else if (/not whitelisted|not on.*access list|IP access list|IP address.*allowed/i.test(messageText)) category = 'ip_access_restriction';
  else if (/ETIMEDOUT|ECONNRESET|ServerSelectionTimeout|timed out/i.test(codeText + ' ' + messageText)) category = 'network_timeout';
  else if (/ECONNREFUSED|MongoNetworkError|server selection/i.test(codeText + ' ' + messageText)) category = 'database_server_unavailable';

  const causes = chain.slice(1).map((item) => ({
    name: item.name || 'Error',
    code: item.code || item.codeName || null,
    message: redactSensitiveText(item.message),
  }));
  return {
    category,
    errorName: error?.name || 'Error',
    errorCode: error?.code || error?.codeName || null,
    message: redactSensitiveText(error?.message),
    causes,
  };
}

function validateMongoUri(uri) {
  if (typeof uri !== 'string' || !uri.trim()) {
    const error = new Error('MONGODB_URI is required but is not set.');
    error.code = 'MONGODB_URI_MISSING';
    throw error;
  }
  if (!/^mongodb(?:\+srv)?:\/\/\S+$/i.test(uri)) {
    const error = new Error('MONGODB_URI must use the mongodb:// or mongodb+srv:// scheme and contain no whitespace.');
    error.code = 'MONGODB_URI_INVALID';
    throw error;
  }
}

export async function connectDatabase(uri) {
  validateMongoUri(uri);
  const signature = createHash('sha256').update(uri).digest('hex');
  mongoose.set('strictQuery', true);
  if (mongoose.connection.readyState === 1) {
    if (activeUriSignature && activeUriSignature !== signature) {
      const error = new Error('This process is already connected using a different MongoDB configuration.');
      error.code = 'MONGODB_CONNECTION_ALREADY_OPEN';
      throw error;
    }
    activeUriSignature ||= signature;
    return mongoose.connection;
  }
  if (connectionAttempt) {
    if (connectionAttempt.signature !== signature) {
      const error = new Error('A MongoDB connection attempt is already in progress using a different configuration.');
      error.code = 'MONGODB_CONNECTION_ALREADY_OPEN';
      throw error;
    }
    return connectionAttempt.promise;
  }

  const promise = mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
    .then((connection) => { activeUriSignature = signature; return connection; })
    .finally(() => { connectionAttempt = null; });
  connectionAttempt = { signature, promise };
  return promise;
}

export { validateMongoUri };

export async function disconnectDatabase() {
  try { return await mongoose.disconnect(); }
  finally { activeUriSignature = null; connectionAttempt = null; }
}
