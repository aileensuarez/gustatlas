import { appPath } from '../../../../core/paths';
import type { SpreadRow } from '../../backend/lib/spread';
import Icon from '../../../../core/frontend/components/Icon';
import { Agreement, Panel } from '../../../../core/frontend/components/Parts';
import { dayHour, num, temp, wind, rain } from '../../../../core/frontend/format';
import { useJson } from '../../../../core/frontend/useJson';
import '../styles/spread.css';

type Reply = { location: { timezone: string | null }; rows: SpreadRow[] };

// Fills the "location.aside" spot: the hours in the next three days where the models disagree most.
export default function SpreadLocationAside({ slug }: { slug: string }) {
  const result = useJson<Reply>(`/api/spread?location=${encodeURIComponent(slug)}&hours=72&top=5`);
  return (
    <Panel title="Where the models disagree" icon="layers" id="spread-aside" className="aside">
      {result.state === 'loading' && <p className="muted" aria-busy="true">Checking model spread…</p>}
      {result.state === 'error' && <p className="muted">Model spread could not be loaded.</p>}
      {result.state === 'ready' && (result.data.rows.length ? (
        <ul className="rows">
          {result.data.rows.map(r => (
            <li key={r.time}>
              <span className="row-title"><strong>{dayHour(r.time, result.data.location.timezone)}</strong><Agreement level={r.level} /></span>
              <span className="muted">{num(r.temperature?.min)}–{temp(r.temperature?.max)} · gusts {num(r.gust?.min)}–{wind(r.gust?.max)} · rain {num(r.rain?.min, 1)}–{rain(r.rain?.max)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="muted">The four models agree closely for the next three days.</p>)}
      <a className="more" href={appPath(`/models?location=${encodeURIComponent(slug)}`)}>Compare hour by hour<Icon name="arrow" size={15} /></a>
    </Panel>
  );
}
