// Starts the web server. `npm run dev` passes --dev; `npm start` serves the built files.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import express from 'express';
import { closePool } from '../../core/backend/db/client.ts';
import { startIngest } from '../../core/backend/ingest.ts';
import { securityHeaders } from '../../core/backend/security.ts';

try { process.loadEnvFile('.env'); } catch { /* no .env file: use the environment */ }

const dev = process.argv.includes('--dev');
const port = Number(process.env.PORT ?? 3000);
const basePath = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
const app = express();
const mounted = express.Router();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY === 'loopback') app.set('trust proxy', 'loopback');
app.use(securityHeaders({ development: dev }));

if (dev) {
  const { createServer } = await import('vite');
  const vite = await createServer({ appType: 'custom', server: { middlewareMode: true } });
  app.use(vite.middlewares);
  app.use(async (req, res, next) => {
    try {
      const { handler } = await vite.ssrLoadModule('/app/backend/handler.tsx');
      const template = await vite.transformIndexHtml(req.originalUrl, readFileSync('index.html', 'utf8'));
      handler(template)(req, res, next);
    } catch (error) {
      vite.ssrFixStacktrace(error as Error);
      next(error);
    }
  });
} else {
  mounted.get('/.well-known/security.txt', (_req, res) => {
    res.sendFile(resolve('dist/client/.well-known/security.txt'), { dotfiles: 'allow' });
  });
  mounted.use(express.static('dist/client', { index: false }));
  const { handler } = await import(pathToFileURL(resolve('dist/server/handler.js')).href);
  mounted.use(handler(readFileSync('dist/client/index.html', 'utf8')));
  app.use(basePath || '/', mounted);
}

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  res.status(500).type('text/plain').send('Something went wrong.');
});

const server = app.listen(port, process.env.HOST ?? '127.0.0.1', () => console.log(`http://localhost:${port}`));
// Fetch live forecasts in the background (set INGEST=off to skip, for example in tests).
const ingest = process.env.INGEST === 'off' ? null : startIngest();

// Stop cleanly: no new requests, finish the fetch in progress, then close the database.
let closing = false;
async function shutdown(signal: string) {
  if (closing) return;
  closing = true;
  console.log(`${signal}: shutting down`);
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  server.close();
  server.closeIdleConnections();
  await ingest?.stop();
  await closePool();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
