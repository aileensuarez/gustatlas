import { appPath } from '../../../../core/paths';
import type { DriftData } from '../../backend/loaders/drift';
import { METRICS } from '../../content/metrics';
import { MODELS } from '../../../../core/weather';
import Icon from '../../../../core/frontend/components/Icon';
import { Empty, Meta, PageHeader, Panel, SourceNote } from '../../../../core/frontend/components/Parts';
import LineChart from '../../../../core/frontend/components/LineChart';
import { dayHour, num, stamp } from '../../../../core/frontend/format';
import type { Metadata, PageProps } from '../../../../core/frontend/page';
import '../styles/drift.css';

export const meta = ({ data }: { data: unknown }): Metadata => {
  const place = (data as DriftData | null)?.location;
  return {
    title: place ? `${place.name} forecast drift` : 'Forecast drift',
    description: place ? `How the stored forecasts for ${place.name} changed between older and newer fetch snapshots for the same hour.` : undefined,
    indexable: false,
  };
};

const label = (id: string) => MODELS.find(m => m.id === id)?.label ?? id;

export default function DriftPage({ data }: PageProps<DriftData>) {
  const { location, locations, metric, summaries, changes, target, traces } = data;
  const unit = METRICS.find(m => m.id === metric)!;
  const tz = location.timezone;
  const digits = metric === 'precipitation_mm' ? 1 : 1;
  const base = `/drift?location=${encodeURIComponent(location.slug)}&metric=${metric}`;
  const stored = Math.max(0, ...summaries.map(m => m.runs));
  return (
    <>
      <PageHeader title="Forecast drift" icon="trend"
        lead="When GustAtlas detects changed forecast values, it saves a new snapshot. The timestamps are when GustAtlas saved those values. Compare snapshots for the same forecast hour to see how predictions shifted."
        meta={<Meta icon="layers">{stored} {stored === 1 ? 'snapshot' : 'snapshots'} stored per model at most</Meta>} />
      <form className="toolbar" method="get">
        <label>Location<select name="location" defaultValue={location.slug}>{locations.map(l => <option key={l.id} value={l.slug}>{l.name}</option>)}</select></label>
        <label>Measure<select name="metric" defaultValue={metric}>{METRICS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
        <button className="button" type="submit"><Icon name="search" />Show</button>
      </form>

      <Panel title={`Stored forecast snapshots for ${location.name}`} icon="layers" id="runs" flush>
        {!summaries.length ? <Empty icon="refresh">Nothing stored yet. The first fetch is under way.</Empty> : (
          <div className="table-scroll">
            <table className="table stack">
              <thead><tr><th scope="col">Model</th><th scope="col">Runs stored</th><th scope="col">Oldest</th><th scope="col">Newest</th></tr></thead>
              <tbody>{summaries.map(s => <tr key={s.model}><th scope="row"><span className="model-name"><i className={`dot m-${Math.max(0, MODELS.findIndex(m => m.id === s.model))}`} />{label(s.model)}</span></th><td data-label="Runs stored" className="num">{s.runs}</td><td data-label="Oldest">{stamp(s.firstIssuedAt)}</td><td data-label="Newest">{stamp(s.lastIssuedAt)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </Panel>

      {!changes.length ? (
        <Empty icon="clock">
          No drift to show yet. Drift needs at least two saved snapshots that cover the same hour.
          This page fills in on its own as the app keeps fetching.
        </Empty>
      ) : (
        <>
          {target && (
            <LineChart heading={`How ${dayHour(target, tz)} was forecast, run by snapshot`} icon="trend"
              title={`${location.name} ${unit.label.toLowerCase()} forecast for ${dayHour(target, tz)}, by snapshot`} unit={unit.unit} timeZone={tz}
              series={traces.map(t => ({ id: t.model, label: label(t.model), points: t.points.map(p => ({ t: Date.parse(p.issuedAt), v: p.value })) }))} />
          )}
          <Panel title="What moved most" icon="trend" id="moved" flush note="Select an hour to chart its saved forecasts.">
            <div className="table-scroll">
              <table className="table stack">
                <thead><tr><th scope="col">Hour</th><th scope="col">Model</th><th scope="col">Oldest snapshot</th><th scope="col">Newest snapshot</th><th scope="col">Change</th><th scope="col">Snapshots</th></tr></thead>
                <tbody>
                  {changes.map(c => (
                    <tr key={`${c.model}${c.time}`} aria-current={c.time === target ? 'true' : undefined}>
                      <th scope="row"><a href={appPath(`${base}&target=${encodeURIComponent(c.time)}`)}>{dayHour(c.time, tz)}</a></th>
                      <td data-label="Model">{label(c.model)}</td>
                      <td data-label="Oldest snapshot" className="num">{num(c.first, digits)} <span className="muted">{stamp(c.firstIssuedAt)}</span></td>
                      <td data-label="Newest snapshot" className="num">{num(c.last, digits)} <span className="muted">{stamp(c.lastIssuedAt)}</span></td>
                      <td data-label="Change" className={c.delta >= 0 ? 'delta up num' : 'delta down num'}>{c.delta >= 0 ? '+' : ''}{c.delta.toFixed(digits)}{unit.unit}</td>
                      <td data-label="Snapshots" className="num">{c.runs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
      <SourceNote checkedAt={location.lastCheckedAt} />
    </>
  );
}
