import { absoluteUrl } from '../../core/paths';
import type { Metadata } from '../../core/frontend/page';
import { site } from '../../core/site';
import { allowsIndexing } from '../../core/seo';
import { structuredData } from '../../core/frontend/seo';
import { pages } from '../../generated/features';
import { views } from '../../generated/views';
import type { State } from './App';

// Title, description, canonical and robots for a page; used by the server and on in-place navigation.
export function pageHead(state: State, path: string) {
  const view = views[state.route];
  const ok = state.status === 200 && view;
  const meta: Metadata = (ok && (view.meta?.(state) ?? view.metadata)) || {};
  const page = pages.find(p => p.path === state.route);
  const hidden = !ok || !allowsIndexing(site.url, site.mode) || !(meta.indexable ?? page?.indexable);
  return {
    title: !ok ? `Error ${state.status}` : meta.title ? `${meta.title} · ${site.name}` : site.name,
    description: meta.description ?? site.description,
    canonical: hidden ? null : absoluteUrl(path, site.url),
    url: absoluteUrl(path, site.url),
    jsonld: hidden ? null : structuredData(state, path),
  };
}


type Tag = ['name' | 'property', string, string];

// Share tags that change from page to page. In-place navigation updates these too.
export const pageTags = ({ title, description, url }: Head): Tag[] => [
  ['property', 'og:title', title], ['property', 'og:description', description], ['property', 'og:url', url],
  ['name', 'twitter:title', title], ['name', 'twitter:description', description],
];

// Share tags and browser colour that are the same on every page.
export const siteTags = (): Tag[] => {
  const image = absoluteUrl(site.image.path, site.url);
  return [
    ['property', 'og:type', 'website'], ['property', 'og:site_name', site.name], ['property', 'og:image', image],
    ['property', 'og:image:width', String(site.image.width)], ['property', 'og:image:height', String(site.image.height)], ['property', 'og:image:alt', site.image.alt],
    ['name', 'twitter:card', 'summary_large_image'], ['name', 'twitter:image', image], ['name', 'twitter:image:alt', site.image.alt],
    ['name', 'theme-color', site.themeColor],
  ];
};

export type Head = ReturnType<typeof pageHead>;
