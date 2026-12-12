// Site-wide settings. Change these first.
export const site = {
  name: 'GustAtlas',
  description: 'Live hourly forecasts from four weather models side by side: model spread, forecast drift and the best outdoor windows.',
  // Share image (public/social.png, 1200x630) and browser colour.
  image: { path: '/social.png', width: 1200, height: 630, alt: 'GustAtlas: four weather models, one honest forecast. Model spread, forecast drift and the best outdoor windows.' },
  themeColor: '#0a62c9',
  // Public URL, used for canonical links and the sitemap. Set SITE_URL in production.
  url: globalThis.process?.env.SITE_URL ?? 'http://localhost:3000',
  // 'public': search engines may index pages that are marked indexable.
  // 'private': every page gets noindex, robots blocks all crawlers, and the sitemap is empty.
  mode: (globalThis.process?.env.SITE_MODE === 'private' ? 'private' : 'public') as 'public' | 'private',
};
