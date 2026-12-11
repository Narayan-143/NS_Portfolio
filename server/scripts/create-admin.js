import bcrypt from 'bcryptjs';
import { loadConfig } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import AdminUser from '../src/models/AdminUser.js';

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== 'function') {
      reject(new Error('Run this command in an interactive terminal so the password can be entered without echo.'));
      return;
    }
    process.stdout.write(prompt);
    input.setRawMode(true);
    input.resume();
    let value = '';
    const onData = (buffer) => {
      const char = buffer.toString('utf8');
      if (char === String.fromCharCode(3)) {
        cleanup();
        reject(new Error('Administrator setup cancelled.'));
      } else if (char === '\r' || char === '\n') {
        cleanup();
        process.stdout.write('\n');
        resolve(value);
      } else if (char === String.fromCharCode(127) || char === '\b') {
        value = value.slice(0, -1);
      } else if (char >= ' ') {
        value += char;
      }
    };
    const cleanup = () => {
      input.off('data', onData);
      input.setRawMode(false);
      input.pause();
    };
    input.on('data', onData);
  });
}

let connected = false;
try {
  const config = loadConfig();
  if (!config.mongoUri) throw new Error('Set MONGODB_URI in server/.env before creating the administrator.');
  if (!config.adminEmail) throw new Error('Set ADMIN_EMAIL in server/.env before creating the administrator.');
  await connectDatabase(config.mongoUri);
  connected = true;
  if (await AdminUser.countDocuments({}) > 0) {
    throw new Error('An administrator already exists. This setup command cannot create another account.');
  }
  const password = await readHidden('New administrator password (minimum 12 characters): ');
  const confirmation = await readHidden('Confirm administrator password: ');
  if (password.length < 12) throw new Error('Password must be at least 12 characters long.');
  if (password !== confirmation) throw new Error('Passwords do not match.');
  const passwordHash = await bcrypt.hash(password, 12);
  await AdminUser.create({ loginIdentifier: config.adminEmail.toLowerCase(), passwordHash });
  process.stdout.write('Administrator created for ' + config.adminEmail.toLowerCase() + '.\n');
} catch (error) {
  process.stderr.write('Administrator setup failed: ' + error.message + '\n');
  process.exitCode = 1;
} finally {
  if (connected) await disconnectDatabase();
}
