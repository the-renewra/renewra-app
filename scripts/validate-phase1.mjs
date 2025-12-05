import { execSync, spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const log = (msg) => console.log(`\n[phase1] ${msg}`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let backendProcess = null;

async function pingHealth(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`status ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function ensureBackend(url) {
  try {
    await pingHealth(url);
    return false; // already running
  } catch (err) {
    log('Backend not reachable; starting ephemeral backend server...');
    backendProcess = spawn('node', ['server.js'], {
      cwd: path.join(ROOT, 'backend'),
      stdio: 'inherit',
    });
    // Wait for server to boot
    const maxAttempts = 6;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      await sleep(1000 * (attempt + 1));
      try {
        await pingHealth(url);
        return true;
      } catch (healthErr) {
        if (attempt === maxAttempts - 1) {
          throw new Error(`Ephemeral backend failed to start: ${healthErr.message}`);
        }
      }
    }
  }
}

function shutdownBackend() {
  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill('SIGINT');
  }
}

async function ensureSchemaPatched() {
  const schemaPath = path.join(ROOT, 'schema.sql');
  const schema = await readFile(schemaPath, 'utf8');
  if (/email\s+text\s+not\s+null/i.test(schema)) {
    throw new Error('profiles.email is still NOT NULL in schema.sql');
  }
  log('Schema confirms profiles.email is nullable ✅');
}

async function verifyHealthEndpoint(url) {
  log(`Checking backend health at ${url} ...`);
  const data = await pingHealth(url).catch((err) => {
    throw new Error(`Unable to reach backend health endpoint: ${err.message}`);
  });
  if (data.status === 'unseeded') {
    throw new Error('Database reports unseeded. Run scripts/seed-dev.sql first.');
  }
  log('Backend health looks good ✅');
}

function runUnitTests() {
  log('Running critical unit tests (svg + AppContext) ...');
  execSync('npm test -- src/utils/svg.test.ts src/contexts/AppContext.test.tsx', {
    cwd: ROOT,
    stdio: 'inherit',
    shell: true,
  });
}

(async () => {
  try {
    await ensureSchemaPatched();
    const url = process.env.PHASE1_HEALTH_URL || 'http://localhost:5000/api/health';
    const spawned = await ensureBackend(url);
    await verifyHealthEndpoint(url);
    runUnitTests();
    if (spawned) {
      log('Shutting down ephemeral backend server...');
    }
    shutdownBackend();
    log('Phase 1 validation passed ✅');
  } catch (err) {
    shutdownBackend();
    console.error(`\n❌ Phase 1 validation failed: ${err.message}`);
    process.exit(1);
  }
})();
