import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { securityHeaders } from './security.ts';

async function check(trusted: boolean, work: (origin: string) => Promise<void>, development = false) {
  const app = express();
  if (trusted) app.set('trust proxy', 'loopback');
  app.use(securityHeaders({ development }));
  app.get('/page', (_req, res) => res.send('<h1>Weather</h1>'));
  app.get('/api/test', (_req, res) => res.json({ ok: true }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(done => server.once('listening', done));
  try { await work(`http://127.0.0.1:${(server.address() as { port: number }).port}`); }
  finally { await new Promise<void>(done => server.close(() => done())); }
}

test('production headers protect HTML, JSON and missing paths without disabling location', async () => {
  await check(true, async origin => {
    for (const path of ['/page', '/api/test', '/missing']) {
      const response = await fetch(origin + path, { headers: { 'X-Forwarded-Proto': 'https' } });
      const csp = response.headers.get('content-security-policy')!;
      if (path === '/missing') {
        // Express's terminal 404 handler replaces CSP with an even stricter policy.
        assert.equal(csp, "default-src 'none'");
      } else {
        assert.match(csp, /script-src 'self';/);
        assert.match(csp, /frame-ancestors 'none'/);
        assert.match(csp, /style-src-attr 'unsafe-inline'/);
      }
      assert.doesNotMatch(csp, /unsafe-eval|ws:/);
      assert.equal(response.headers.get('x-frame-options'), 'DENY');
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(response.headers.get('strict-transport-security'), 'max-age=31536000');
      assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
      assert.equal(response.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=(self)');
      await response.text();
    }
  });
});

test('untrusted forwarded protocol cannot enable HSTS on an HTTP request', async () => {
  await check(false, async origin => {
    const response = await fetch(origin + '/page', { headers: { 'X-Forwarded-Proto': 'https' } });
    assert.equal(response.headers.get('strict-transport-security'), null);
    await response.text();
  });
});

test('development permits Vite scripts and HMR without weakening production', async () => {
  await check(false, async origin => {
    const response = await fetch(origin + '/page');
    const csp = response.headers.get('content-security-policy')!;
    assert.match(csp, /script-src 'self' 'unsafe-inline'/);
    assert.match(csp, /connect-src 'self' ws: wss:/);
    await response.text();
  }, true);
});
