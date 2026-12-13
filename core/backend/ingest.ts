import { pruneForecastHistory } from './weather/retention.ts';
import { RateLimited } from './weather/openmeteo.ts';
import { refreshPlace } from './weather/refresh.ts';
import { listLocations, markError } from './weather/store.ts';

// Keeps forecasts current. Open-Meteo allows far more calls than this uses: one request per place per refresh.
const REFRESH_MINUTES = Math.max(15, Number(process.env.REFRESH_MINUTES) || 60);
const GAP_MS = 500; // pause between places so a refresh never bursts
const CHECK_EVERY_MS = 5 * 60_000;

export type Ingest = { stop: () => Promise<void> };

export function startIngest(log: (message: string) => void = console.log): Ingest {
  const stopping = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  let running: Promise<void> = Promise.resolve();
  let pausedUntil = 0;
  let lastPruned = 0;

  const sleep = (ms: number) => new Promise<void>(resolve => {
    const done = () => { clearTimeout(t); stopping.signal.removeEventListener('abort', done); resolve(); };
    const t = setTimeout(done, ms);
    stopping.signal.addEventListener('abort', done, { once: true });
    if (stopping.signal.aborted) done();
  });

  async function refresh() {
    if (Date.now() < pausedUntil) return;
    if (Date.now() - lastPruned >= 24 * 60 * 60_000) {
      try {
        const removed = await pruneForecastHistory();
        lastPruned = Date.now();
        log(`ingest: history cleanup removed ${removed} old runs`);
      } catch { log('ingest: history cleanup will retry after the database is ready'); }
    }
    let places;
    try { places = await listLocations(); } catch (error) { return void log(`ingest: database not ready (${(error as Error).message})`); }
    for (const place of places) {
      if (stopping.signal.aborted) return;
      const checked = place.lastCheckedAt ? Date.parse(place.lastCheckedAt) : 0;
      // A failed place is tried again on the next check; a good one waits for the refresh interval.
      const due = !checked || (!place.lastSuccessfulAt && !place.lastError) || Date.now() - checked >= REFRESH_MINUTES * 60_000 - 30_000 || (place.lastError !== null && Date.now() - checked >= CHECK_EVERY_MS);
      if (!due) continue;
      try {
        const added = await refreshPlace(place, stopping.signal);
        log(`ingest: ${place.slug} ${added ? `${added} new run(s)` : 'unchanged'}`);
      } catch (error) {
        if (stopping.signal.aborted) return;
        if (error instanceof RateLimited) {
          pausedUntil = Date.now() + error.retryAfterSeconds * 1000;
          log(`ingest: rate limited, pausing ${Math.round(error.retryAfterSeconds / 60)} min`);
          return;
        }
        log(`ingest: ${place.slug} failed (${(error as Error).message})`);
        await markError(place.id, (error as Error).message).catch(() => {});
      }
      await sleep(GAP_MS);
    }
  }

  const tick = () => {
    running = refresh().catch(error => log(`ingest: ${(error as Error).message}`)).finally(() => {
      if (!stopping.signal.aborted) timer = setTimeout(tick, CHECK_EVERY_MS);
    });
  };
  tick(); // first fetch right away, so the app shows real data without waiting

  return {
    async stop() {
      stopping.abort();
      clearTimeout(timer);
      await running;
    },
  };
}
