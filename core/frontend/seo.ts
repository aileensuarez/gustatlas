import { absoluteUrl } from '../paths';
import { site } from '../site';

// Structured data (JSON-LD) so search engines understand the site, the app and each place. Indexable pages only.
export function structuredData(state: { route: string; data: unknown }, path: string): string | null {
  const at = (to: string) => absoluteUrl(to, site.url);
  const crumbs = (...items: Array<[string, string]>) => ({
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: at(to) })),
  });
  let graph: object[] = [];
  if (state.route === '/') {
    graph = [
      { '@type': 'WebSite', '@id': at('/#site'), name: site.name, url: at('/'), description: site.description, inLanguage: 'en' },
      {
        '@type': 'WebApplication', name: site.name, url: at('/'), description: site.description, applicationCategory: 'WeatherApplication',
        operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        creator: {
          '@type': 'Person', '@id': 'https://aileensuarez.dev/#person', name: 'Aileen Suarez', alternateName: 'Ai Suarez', url: 'https://aileensuarez.dev/',
          sameAs: ['https://www.linkedin.com/in/aileensuarez/', 'https://github.com/aileensuarez'],
        },
        isBasedOn: 'https://github.com/codigoai-dev/starter-project-pern',
        image: at(site.image.path), isPartOf: { '@id': at('/#site') },
      },
    ];
  } else if (state.route === '/locations') {
    graph = [crumbs(['Overview', '/'], ['Locations', '/locations'])];
  } else if (state.route === '/locations/[slug]') {
    const place = (state.data as { location?: { name: string; country: string | null; latitude: number; longitude: number } } | null)?.location;
    if (!place) return null;
    graph = [
      crumbs(['Overview', '/'], [place.name, path]),
      {
        '@type': 'WebPage', url: at(path), name: place.name + ' hourly forecast', isPartOf: { '@id': at('/#site') }, image: at(site.image.path),
        about: { '@type': 'Place', name: place.name, ...(place.country ? { address: { '@type': 'PostalAddress', addressCountry: place.country } } : {}), geo: { '@type': 'GeoCoordinates', latitude: place.latitude, longitude: place.longitude } },
      },
    ];
  }
  // "<" is escaped so the data can never close its own script tag.
  return graph.length ? JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c') : null;
}

