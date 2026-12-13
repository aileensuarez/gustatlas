import type { ModelsData } from '../../backend/loaders/models';
import { forecastIsStale, MODELS } from '../../../../core/weather';
import Icon from '../../../../core/frontend/components/Icon';
import { Agreement, Empty, Meta, PageHeader, Panel, SourceNote } from '../../../../core/frontend/components/Parts';
import LineChart, { type Point } from '../../../../core/frontend/components/LineChart';
import { dayHour, temp, wind, rain } from '../../../../core/frontend/format';
import type { Metadata, PageProps } from '../../../../core/frontend/page';
import '../styles/spread.css';

export const meta = ({ data }: { data: unknown }): Metadata => {
  const place = (data as ModelsData | null)?.location;
  return {
    title: place ? `${place.name} weather model comparison` : 'Model comparison',
    description: place
      ? `See how ECMWF, NOAA GFS, DWD ICON and Canada GEM differ hour by hour for ${place.name}, and which hours carry the most forecast uncertainty.`
      : undefined,
    indexable: false,
  };
};

export default function ModelsPage({ data }: PageProps<ModelsData>) {
  const { location, locations, rows, models, only } = data;
  const tz = location.timezone;
  const shown = only ? rows.filter(r => r.level === 'high' || r.level === 'medium') : rows;
  const times = [...new Set(models.map(m => m.time))];
  const line = (pick: (m: ModelsData['models'][number]) => number | null): Array<{ id: string; label: string; points: Point[] }> =>
    MODELS.map(model => ({
      id: model.id, label: model.label,
      points: times.map(time => ({ t: Date.parse(time), v: pick(models.find(m => m.model === model.id && m.time === time) ?? ({} as never)) ?? null })),
    })).filter(s => s.points.some(p => p.v !== null));
  const high = rows.filter(r => r.level === 'high').length;
  const comparable = rows.filter(r => r.level !== 'limited').length;
  return (
    <>
      <PageHeader title="Model comparison" icon="layers" lead="Compare forecasts from up to four models. The spread is the gap between the highest and lowest available values. Close agreement can still miss the actual weather."
        meta={rows.length ? <Meta icon={high ? 'alert' : 'checkCircle'}><strong>{high}</strong> of {comparable} comparable hours have a high spread</Meta> : undefined} />
      <form className="toolbar" method="get">
        <label>Location
          <select name="location" defaultValue={location.slug}>{locations.map(l => <option key={l.id} value={l.slug}>{l.name}</option>)}</select>
        </label>
        <label className="check"><input type="checkbox" name="only" value="uncertain" defaultChecked={only} />Only uncertain hours</label>
        <button className="button" type="submit"><Icon name="search" />Show</button>
      </form>

      {rows.length > 0 && (location.lastError || forecastIsStale(location)) && <p className="notice" role="status">Showing the last available model comparison. Check when the forecast was last fetched before using it.</p>}
      {!rows.length ? <Empty icon="refresh">No forecast stored for {location.name} yet. The first fetch is under way.</Empty> : (
        <>
          <div className="chart-grid">
            <LineChart heading="Temperature by model" icon="thermometer" title={`${location.name} temperature by model`} unit="°C" timeZone={tz} series={line(m => m.temperature_c)} />
            <LineChart heading="Wind gusts by model" icon="wind" title={`${location.name} wind gusts by model`} unit="km/h" timeZone={tz} series={line(m => m.wind_gust_kmh)} />
          </div>
          <Panel title="Hour by hour" icon="clock" id="hours" flush note="Lowest to highest value across available models.">
            <div className="table-scroll tall">
              <table className="table sticky">
                <caption className="sr-only">Range of each variable across available models, per hour</caption>
                <thead><tr><th scope="col">Hour</th><th scope="col">Temp range</th><th scope="col">Gust range</th><th scope="col">Rain range</th><th scope="col">Agreement</th></tr></thead>
                <tbody>
                  {shown.map(r => (
                    <tr key={r.time}>
                      <th scope="row">{dayHour(r.time, tz)}</th>
                      <td className="num">{temp(r.temperature?.min)} – {temp(r.temperature?.max)}</td>
                      <td className="num">{wind(r.gust?.min)} – {wind(r.gust?.max)}</td>
                      <td className="num">{rain(r.rain?.min)} – {rain(r.rain?.max)}</td>
                      <td><Agreement level={r.level} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!shown.length && <Empty icon="checkCircle">{comparable ? "No material disagreement in the hours with enough model data." : "There is insufficient model data for a comparison."}</Empty>}
          </Panel>
        </>
      )}
      <SourceNote checkedAt={location.lastSuccessfulAt} />
    </>
  );
}
