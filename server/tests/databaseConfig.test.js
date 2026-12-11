import test from 'node:test';
import assert from 'node:assert/strict';
import { describeMongoConnectionFailure, validateMongoUri, connectDatabase } from '../src/config/database.js';
import { loadConfig } from '../src/config/env.js';

test('MongoDB URI validation distinguishes missing and malformed values without echoing input', async () => {
  assert.throws(() => validateMongoUri(''), (error) => error.code === 'MONGODB_URI_MISSING');
  assert.throws(() => validateMongoUri('not-a-uri-secret-value'), (error) => error.code === 'MONGODB_URI_INVALID' && !error.message.includes('secret-value'));
  await assert.rejects(connectDatabase(''), (error) => error.code === 'MONGODB_URI_MISSING');
  assert.doesNotThrow(() => validateMongoUri('mongodb+srv://example.test/NSPortfolio'));
});

test('connection diagnostics classify DNS, authentication, and TLS failures', () => {
  const dnsError = Object.assign(new Error('querySrv EAI_AGAIN'), { name: 'MongoNetworkError', code: 'EAI_AGAIN' });
  assert.equal(describeMongoConnectionFailure(dnsError).category, 'dns_resolution_failure');
  const authError = Object.assign(new Error('Authentication failed'), { name: 'MongoServerError', code: 18 });
  assert.equal(describeMongoConnectionFailure(authError).category, 'authentication_failure');
  const tlsError = Object.assign(new Error('TLS alert internal error'), { name: 'MongoNetworkError', code: 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR' });
  assert.equal(describeMongoConnectionFailure(tlsError).category, 'tls_handshake_failure');
  assert.equal(describeMongoConnectionFailure(new Error('Missing or invalid backend configuration: MONGODB_URI (invalid MongoDB URI format).')).category, 'invalid_mongodb_uri');
  assert.equal(describeMongoConnectionFailure(new Error('MONGODB_URI is required but is not set.')).category, 'missing_environment_variable');
});

test('nested server-selection diagnostics redact MongoDB URIs and credential labels', () => {
  const nested = Object.assign(
    new Error('TLS failure at mongodb+srv://admin:password-secret@cluster.test/NSPortfolio?token=private'),
    { name: 'MongoNetworkError', code: 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR' },
  );
  const error = Object.assign(new Error('Could not connect to any MongoDB Atlas servers.'), {
    name: 'MongooseServerSelectionError',
    reason: { servers: new Map([['node', { error: nested }]]) },
  });
  const diagnostic = describeMongoConnectionFailure(error);
  const serialized = JSON.stringify(diagnostic);
  assert.equal(diagnostic.category, 'tls_handshake_failure');
  assert.equal(diagnostic.causes[0].name, 'MongoNetworkError');
  assert.doesNotMatch(serialized, /password-secret|admin:|token=private|mongodb\+srv:\/\//i);
  assert.match(serialized, /MongoDB URI redacted/);
});

test('Vercel deployment settings are optional and production URL validation never echoes values', () => {
  const localConfig = loadConfig({ NODE_ENV: 'test' });
  assert.equal(localConfig.vercelDeployHookUrl, '');
  assert.equal(localConfig.vercelProductionUrl, '');
  const configured = loadConfig({
    NODE_ENV: 'test',
    VERCEL_DEPLOY_HOOK_URL: 'https://api.vercel.com/v1/integrations/deploy/project/private-hook',
    VERCEL_PRODUCTION_URL: 'https://portfolio.example.test',
  });
  assert.equal(configured.vercelProductionUrl, 'https://portfolio.example.test');
  assert.throws(() => loadConfig({ NODE_ENV: 'test', VERCEL_PRODUCTION_URL: 'http://portfolio.example.test' }), /HTTPS URL/);
  assert.throws(() => loadConfig({ NODE_ENV: 'test', VERCEL_DEPLOY_HOOK_URL: 'http://example.test/private-hook' }), (error) => {
    assert.match(error.message, /HTTPS URL/);
    assert.doesNotMatch(error.message, /private-hook|example\.test/);
    return true;
  });
});
