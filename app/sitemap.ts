import { absoluteUrl, appPath } from '../core/paths';
import { site } from '../core/site';
import { allowsIndexing } from '../core/seo';
import { listLocations } from '../core/backend/weather/store';
import { pages } from '../generated/features';

// Pages with a [slug] get one URL per starter location. Places visitors add are left out on purpose.
async function extra(): Promise<string[]> {
  const places = await listLocations().catch(() => []);
  return places.filter(l => l.isSeed).map(l => `/locations/${l.slug}`);
}

export async function sitemap() {
  const listed = !allowsIndexing(site.url, site.mode) ? [] : [...pages.filter(p => p.indexable && !p.path.includes('[')).map(p => p.path), ...(await extra())];
  const urls = listed.map(path => {
    const lastmod = path === '/' ? '<lastmod>2026-12-13</lastmod>' : '';
    return `<url><loc>${absoluteUrl(path, site.url)}</loc>${lastmod}</url>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

export function robots() {
  if (!allowsIndexing(site.url, site.mode)) return 'User-agent: *\nDisallow: /\n';
  return `User-agent: *\nDisallow: ${appPath('/api/')}\nSitemap: ${absoluteUrl('/sitemap.xml', site.url)}\n`;
}
