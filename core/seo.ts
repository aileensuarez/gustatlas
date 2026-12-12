// One indexing policy for rendered metadata and discovery endpoints.
export function allowsIndexing(url: string, mode: 'public' | 'private'): boolean {
  if (mode === 'private') return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return !['localhost', '127.0.0.1', '0.0.0.0', '[::1]', '[::]'].includes(host)
      && !host.endsWith('.localhost') && !host.endsWith('.test');
  } catch { return false; }
}
