import type { RequestHandler } from 'express';

// Apply before static files and routes so HTML, APIs and errors share the policy.
// Weather/geocoding requests run on the server; browser requests stay same-origin.
export function securityHeaders({ development = false }: { development?: boolean } = {}): RequestHandler {
  return (req, res, next) => {
    const policy = [
      "default-src 'self'",
      development ? "script-src 'self' 'unsafe-inline'" : "script-src 'self'",
      development ? "style-src 'self' 'unsafe-inline'" : "style-src 'self'",
      // React's score rings and SVG icons use style attributes, not inline scripts.
      "style-src-attr 'unsafe-inline'",
      "img-src 'self' data:", "font-src 'self'",
      development ? "connect-src 'self' ws: wss:" : "connect-src 'self'",
      "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'", "form-action 'self'",
    ];
    res.set({
      'Content-Security-Policy': policy.join('; '),
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
    });
    // req.secure honours Express's explicitly trusted proxy; never trust an arbitrary header.
    // Do not impose HTTPS on unrelated subdomains owned by a different deployment.
    if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
    next();
  };
}
