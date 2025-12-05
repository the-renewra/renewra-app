import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { requireAuth } from '@clerk/clerk-sdk-node';

import userRoutes from './routes/user.js';
import routineRoutes from './routes/routine.js';
import rewardsRoutes from './routes/rewards.js';
import analyticsRoutes from './routes/analytics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEV_ERROR_LOG_PATH = path.resolve(__dirname, '../dev-error-log.md');

const ensureDevLogSeeded = () => {
  try {
    if (!fs.existsSync(DEV_ERROR_LOG_PATH)) {
      fs.writeFileSync(
        DEV_ERROR_LOG_PATH,
        '# Dev Error Log\n\nIncidents recorded automatically by backend/server.js.\n',
        'utf8',
      );
    }
  } catch (error) {
    console.error('[LOG_SEED] Failed to seed dev-error-log.md', error);
  }
};

const logTimestamp = () => new Date().toISOString();

const appendToDevLog = (message) => {
  try {
    const entry = `\n\n# [${logTimestamp()}] Backend Event\n${message}\n`;
    fs.appendFileSync(DEV_ERROR_LOG_PATH, entry, 'utf8');
  } catch (error) {
    console.error('[DEV_LOG_WRITE] Unable to append to dev-error-log.md', error);
  }
};

const logError = (err, origin) => {
  const safeMessage = err instanceof Error ? `${err.message}\n${err.stack || ''}` : JSON.stringify(err);
  const entry = `[${origin}] ${safeMessage}`;
  console.error(entry);
  appendToDevLog(entry);
};

ensureDevLogSeeded();

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (process.env.FRONTEND_URL || 'http://localhost:5173').split(','),
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (req, res) => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const basePayload = {
    status: 'ok',
    timestamp: logTimestamp(),
    version: process.env.npm_package_version || 'dev',
    mode: 'full',
    checks: {},
  };

  if (!supabaseUrl || !supabaseServiceKey) {
    return res.status(200).json({
      ...basePayload,
      mode: 'degraded',
      checks: {
        supabase: {
          status: 'skipped',
          reason: 'Missing Supabase credentials. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
        },
      },
    });
  }

  try {
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { count, error } = await supabase.from('routines').select('id', { count: 'exact', head: true });

    if (error) {
      console.warn('[HEALTH_SUPABASE]', error.message);
      return res.status(200).json({
        ...basePayload,
        mode: 'degraded',
        checks: {
          supabase: {
            status: 'error',
            reason: error.message,
          },
        },
      });
    }

    if (typeof count !== 'number' || count === 0) {
      return res.status(200).json({
        ...basePayload,
        mode: 'needs-seed',
        checks: {
          supabase: {
            status: 'needs-seed',
            routines: count || 0,
            recovery: 'Run scripts/seed-dev.sql to seed routines.',
          },
        },
      });
    }

    return res.status(200).json({
      ...basePayload,
      checks: {
        supabase: {
          status: 'pass',
          routines: count,
        },
      },
    });
  } catch (error) {
    logError(error, 'Health Check');
    return res.status(200).json({
      ...basePayload,
      mode: 'degraded',
      checks: {
        supabase: {
          status: 'error',
          reason: error.message || 'Unknown Supabase error',
        },
      },
    });
  }
});

app.use('/api/user', requireAuth, userRoutes);
app.use('/api/routine', requireAuth, routineRoutes);
app.use('/api/rewards', requireAuth, rewardsRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use((err, req, res, next) => {
  logError(err || 'Unknown middleware error', 'Express error handler');
  res.status(500).json({ status: 500, message: err?.message || 'Internal server error' });
});

process.on('unhandledRejection', (reason) => logError(reason, 'Unhandled Promise Rejection'));
process.on('uncaughtException', (err) => {
  logError(err, 'Uncaught Exception');
  process.exit(1);
});

const port = Number(process.env.PORT || 5000);
const server = app.listen(port, () => {
  const msg = `[BOOT] Backend running on port ${port}`;
  console.log(msg);
  appendToDevLog(msg);
});

server.on('error', (error) => {
  if (error?.code === 'EADDRINUSE') {
    const msg = `Port ${port} already in use. Stop other backend instances.`;
    console.error(msg);
    appendToDevLog(msg);
    process.exit(1);
  }
  logError(error, 'Server listen error');
});

const gracefulShutdown = (signal) => {
  const msg = `[SHUTDOWN] Received ${signal}. Closing server.`;
  console.log(msg);
  appendToDevLog(msg);
  server.close(() => process.exit(0));
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));