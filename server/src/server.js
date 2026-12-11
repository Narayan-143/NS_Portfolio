import { createApp } from './app.js';
import { assertRuntimeConfig, loadConfig } from './config/env.js';
import { connectDatabase, describeMongoConnectionFailure, disconnectDatabase } from './config/database.js';

let server;
let deploymentService;
let stopping = false;

async function start() {
  let config;
  try {
    config = loadConfig();
    assertRuntimeConfig(config);
  } catch (error) {
    const diagnostic = describeMongoConnectionFailure(error);
    process.stderr.write(`Backend configuration diagnostic: ${JSON.stringify(diagnostic)}\n`);
    throw new Error(`Backend configuration failed (${diagnostic.category}).`);
  }
  try {
    await connectDatabase(config.mongoUri);
  } catch (error) {
    const diagnostic = describeMongoConnectionFailure(error);
    process.stderr.write(`MongoDB connection diagnostic: ${JSON.stringify(diagnostic)}\n`);
    throw new Error(`MongoDB connection failed (${diagnostic.category}).`);
  }
  const app = createApp({ config });
  server = app.listen(config.port, () => {
    process.stdout.write(`Portfolio API listening on port ${config.port} (${config.nodeEnv}).\n`);
  });
  deploymentService = app.locals.deploymentService;
  deploymentService.start();
}

async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  process.stdout.write(`Received ${signal}; shutting down.\n`);
  deploymentService?.stop();
  if (server) await new Promise((resolve) => server.close(resolve));
  await disconnectDatabase();
}

process.once('SIGINT', () => shutdown('SIGINT').then(() => process.exit(0)));
process.once('SIGTERM', () => shutdown('SIGTERM').then(() => process.exit(0)));

start().catch((error) => {
  process.stderr.write(`Backend startup failed: ${error.message}\n`);
  process.exitCode = 1;
});
