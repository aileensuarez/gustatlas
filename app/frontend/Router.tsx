import { basePath } from '../../core/paths';
// In-place navigation: clicking a link swaps the page and keeps the menu and footer.
// Anything it can't handle (files, other sites, a failed request) loads normally.
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import App, { type State } from './App';
import { pageTags, type Head } from './meta';

function tag(selector: string, create: () => HTMLElement, value: string | null, attribute: string) {
  const found = document.head.querySelector(selector);
  if (value === null) return found?.remove();
  (found ?? document.head.appendChild(create())).setAttribute(attribute, value);
}

function applyHead(head: Head) {
  const { title, description, canonical } = head;
  document.title = title;
  const meta = (name: string) => () => Object.assign(document.createElement('meta'), { name });
  tag('meta[name="description"]', meta('description'), description, 'content');
  tag('meta[name="robots"]', meta('robots'), canonical ? null : 'noindex, nofollow', 'content');
  for (const [attribute, key, content] of pageTags(head)) {
    const create = () => { const el = document.createElement('meta'); el.setAttribute(attribute, key); return el; };
    tag(`meta[${attribute}="${key}"]`, create, content, 'content');
  }
  // Structured data follows the page: replace it, or remove it on pages that have none.
  document.head.querySelector('script[type="application/ld+json"]')?.remove();
  if (head.jsonld) document.head.appendChild(Object.assign(document.createElement('script'), { type: 'application/ld+json', text: head.jsonld }));
  tag('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), canonical, 'href');
}

export default function Router({ initial }: { initial: State }) {
  const [view, setView] = useState({ state: initial, key: location.pathname + location.search });

  useEffect(() => {
    let latest = 0;
    let shown = location.pathname + location.search;

    async function show(url: URL, push: boolean, showFocusRing: boolean) {
      const request = ++latest;
      try {
        const response = await fetch(url, { headers: { 'x-page': '1' } });
        if (!response.headers.has('x-page')) throw new Error('not a page');
        const { state, head }: { state: State; head: Head } = await response.json();
        if (request !== latest) return; // a newer click won
        const final = new URL(response.url);
        final.hash = url.hash;
        if (push) history.pushState(null, '', final);
        shown = final.pathname + final.search;
        flushSync(() => setView({ state, key: shown }));
        applyHead(head);
        const target = final.hash && document.getElementById(decodeURIComponent(final.hash.slice(1)));
        if (target) target.scrollIntoView();
        else if (push) window.scrollTo(0, 0);
        // Move focus into the new page. WebKit can show a focus ring even after a pointer click.
        const main = document.querySelector('main');
        if (main) {
          main.tabIndex = -1;
          main.classList.toggle('route-focus-quiet', !showFocusRing);
          main.focus({ preventScroll: true });
        }
      } catch {
        if (request === latest) location.assign(url);
      }
    }

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest?.('a[href]');
      if (!(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute('download')) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname.startsWith(basePath + '/api/') || (basePath && url.pathname !== basePath && !url.pathname.startsWith(basePath + '/'))) return;
      if (url.hash && url.pathname + url.search === shown) return; // same page: let the browser scroll
      event.preventDefault();
      show(url, url.href !== location.href, event.detail === 0);
    }
    function onBack() {
      if (location.pathname + location.search !== shown) show(new URL(location.href), false, false);
    }

    function onFocusOut(event: FocusEvent) {
      if (event.target instanceof HTMLElement) event.target.classList.remove('route-focus-quiet');
    }

    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('click', onClick);
    window.addEventListener('popstate', onBack);
    return () => {
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('click', onClick);
      window.removeEventListener('popstate', onBack);
    };
  }, []);

  return <App {...view.state} url={view.key} />;
}
