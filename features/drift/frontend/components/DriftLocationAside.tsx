import { appPath } from '../../../../core/paths';
import Icon from '../../../../core/frontend/components/Icon';
import { Panel } from '../../../../core/frontend/components/Parts';
import type { Change, RunSummary } from '../../backend/lib/drift';
import { dayHour, num } from '../../../../core/frontend/format';
import { useJson } from '../../../../core/frontend/useJson';
import '../styles/drift.css';

type Reply = { location: { timezone: string | null }; summaries: RunSummary[]; changes: Change[] };

// Fills the "location.aside" spot: the forecast hours that moved most since earlier runs.
export default function DriftLocationAside({ slug }: { slug: string }) {
  const result = useJson<Reply>(`/api/drift?location=${encodeURIComponent(slug)}&top=3`);
  return (
    <Panel title="How the forecast has moved" icon="trend" id="drift-aside" className="aside">
      {result.state === 'loading' && <p className="muted" aria-busy="true">Comparing stored runs…</p>}
      {result.state === 'error' && <p className="muted">Forecast drift could not be loaded.</p>}
      {result.state === 'ready' && (result.data.changes.length ? (
        <ul className="rows">
          {result.data.changes.map(c => (
            <li key={`${c.model}${c.time}`}>
              <span className="row-title"><strong>{dayHour(c.time, result.data.location.timezone)}</strong><span className={c.delta >= 0 ? 'delta up' : 'delta down'}>{c.delta >= 0 ? '+' : ''}{c.delta.toFixed(1)}°</span></span>
              <span className="muted num">{num(c.first, 1, '°')} → {num(c.last, 1, '°')} · {c.runs} runs</span>
            </li>
          ))}
        </ul>
      ) : <p className="muted">Collecting runs: {Math.max(0, ...result.data.summaries.map(s => s.runs))} stored so far. Drift appears once a model publishes a newer forecast.</p>)}
      <a className="more" href={appPath(`/drift?location=${encodeURIComponent(slug)}`)}>See forecast drift<Icon name="arrow" size={15} /></a>
    </Panel>
  );
}
