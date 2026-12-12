// A generic mount path: empty for a standalone site, /some/path when hosted below one.
// Vite embeds the same value in the server and browser builds.
declare const __BASE_PATH__: string;
export const basePath = typeof __BASE_PATH__ === 'string' ? __BASE_PATH__ : (globalThis.process?.env.BASE_PATH ?? '').replace(/\/$/, '');

export function withBase(path: string, base: string): string {
  if (!base || !path.startsWith('/') || path.startsWith('//') || path === base || path.startsWith(base + '/') || path.startsWith(base + '?') || path.startsWith(base + '#')) return path;
  return base + path;
}
export function appPath(path: string): string;
export function appPath(path: URL): URL;
export function appPath(path: string | URL): string | URL { return typeof path === 'string' ? withBase(path, basePath) : path; }
export const absoluteUrl = (path: string, origin: string) => new URL(appPath(path), origin).toString();
