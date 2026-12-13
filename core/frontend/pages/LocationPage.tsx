import { forecastIsStale } from '../../weather';
import type { LocationData } from '../../backend/loaders/location';
import { MODELS } from '../../weather';
import { Slot } from '../../../generated/slots';
import LineChart, { type Point } from '../components/LineChart';
import RainChart from '../components/RainChart';
import { Empty, Meta, PageHeader, Panel, SourceNote, Stat } from '../components/Parts';
import { coords, dateLabel, dayHour, num, rain, stamp, temp, wind } from '../format';
import type { Metadata, PageProps } from '../page';
import '../styles/weather.css';

export const meta = ({ data }: { data: unknown }): Metadata => {
  const place = (data as LocationData | null)?.location;
  return {
    title: place ? `${place.name} hourly weather forecast and model comparison` : 'Location',
    description: place
      ? `Hourly temperature, rain and wind for ${place.name} from ECMWF, NOAA GFS, DWD ICON and Canada GEM, with where the models disagree.`
      : undefined,
    indexable: place?.isSeed === true, // only the maintained atlas locations belong in search
  };
};

const label = (id: string) => MODELS.find(m => m.id === id)?.label ?? id;

export default function LocationPage({ data }: PageProps<LocationData>) {
  const { location, hours, now, days } = data;
  const tz = location.timezone;
  const pts = (pick: (h: (typeof hours)[number]) => number | null | undefined): Point[] => hours.map(h => ({ t: Date.parse(h.time), v: pick(h) ?? null }));
  const rainHours = hours.filter(h => h.precipitation_mm !== null);
  const totalRain = rainHours.length === 72 ? rainHours.reduce((sum, h) => sum + h.precipitation_mm!.median, 0) : null;
  const dryHours = rainHours.filter(h => h.precipitation_mm!.median < 0.1).length;
  const gusts = hours.flatMap(h => h.wind_gust_kmh ? [h.wind_gust_kmh.median] : []);
  const topGust = gusts.length ? Math.max(...gusts) : null;
  const wettest = hours.reduce<(typeof hours)[number] | null>((best, h) => ((h.precipitation_mm?.median ?? 0) > (best?.precipitation_mm?.median ?? -1) ? h : best), null);
  return (
    <>
      <PageHeader title={`${location.name} hourly weather forecast`} icon="pin" crumbs={[{ label: 'Overview', href: '/' }, { label: location.name }]}
        lead="Compare temperature, precipitation and wind across the available weather models."
        meta={<>
          {location.country && <Meta icon="globe">{location.country}</Meta>}
          <Meta icon="pin">{coords(location.latitude, location.longitude)}</Meta>
          {tz && <Meta icon="clock">{tz}</Meta>}
          <Meta icon="refresh">Last successful fetch {stamp(location.lastSuccessfulAt)}</Meta>
        </>} />

      {(location.lastError || forecastIsStale(location)) && location.lastSuccessfulAt && (
        <p className="notice" role="status">Showing the last available forecast. {location.lastError ? 'The latest refresh failed.' : 'The forecast has not been refreshed in over three hours.'}</p>
      )}

      {!hours.length ? (
        <Empty icon="refresh">No hourly forecast is available for this location right now. Check again after the next refresh.</Empty>
      ) : (
        <>
          <Panel title="Forecast by model" icon="thermometer" id="now" note={<>Hour starting {dayHour(hours[0]!.time, tz)}. Forecast values from the latest successful fetch.</>} className="plain">
            <ul className="model-tiles">
              {now.map(m => (
                <li key={m.model} className={`model-tile m-${Math.max(0, MODELS.findIndex(x => x.id === m.model))}`}>
                  <span className="model-name"><i className="dot" />{label(m.model)}</span>
                  <span className="big">{temp(m.temperature_c)}</span>
                  <span className="stats">
                    <Stat icon="drop" label="rain" value={rain(m.precipitation_mm)} />
                    <Stat icon="wind" label="wind" value={wind(m.wind_speed_kmh)} />
                    <Stat icon="wind" label="gusts" value={wind(m.wind_gust_kmh)} />
                    <Stat icon="cloud" label="cloud" value={num(m.cloud_cover_pct, 0, '%')} />
                  </span>
                </li>
              ))}
            </ul>
          </Panel>

          <div className="chart-grid">
            <LineChart heading="Temperature" icon="thermometer" title={`${location.name} temperature, next 72 hours`} unit="°C" timeZone={tz}
              band={{ min: pts(h => h.temperature_c?.min), max: pts(h => h.temperature_c?.max), label: 'Range across models' }}
              series={[{ id: 'median', label: 'Median across models', points: pts(h => h.temperature_c?.median) }]} />
            <LineChart heading="Wind gusts" icon="wind" title={`${location.name} wind gusts, next 72 hours`} unit="km/h" timeZone={tz}
              band={{ min: pts(h => h.wind_gust_kmh?.min), max: pts(h => h.wind_gust_kmh?.max), label: 'Range across models' }}
              series={[{ id: 'median', label: 'Median across models', points: pts(h => h.wind_gust_kmh?.median) }]} />
            <RainChart heading="Precipitation" title={`${location.name} rain, next 72 hours`} timeZone={tz}
              bars={hours.map(h => ({ t: Date.parse(h.time), median: h.precipitation_mm?.median ?? null, max: h.precipitation_mm?.max ?? null }))} />
            <Panel title="Rain outlook" icon="drop" id="rain-outlook" note="Hourly medians from available models. The 72-hour total needs complete coverage.">
              <div className="facts">
                <div><span className="fact-label">Total rain</span><strong>{rain(totalRain)}</strong></div>
                <div><span className="fact-label">Dry hours</span><strong>{rainHours.length ? `${dryHours} of ${rainHours.length} with data` : "Unavailable"}</strong></div>
                <div><span className="fact-label">Wettest hour</span><strong>{wettest && (wettest.precipitation_mm?.median ?? 0) > 0 ? `${dayHour(wettest.time, tz)} · ${rain(wettest.precipitation_mm?.median)}` : rainHours.length ? 'No measurable precipitation in available hours' : 'Unavailable'}</strong></div>
                <div><span className="fact-label">Top median gust</span><strong>{wind(topGust)}</strong></div>
              </div>
            </Panel>
          </div>

          <Panel title="Seven days" icon="calendar" id="days" flush note="Medians of available models. Days at the edges may be partial.">
            <div className="table-scroll">
              <table className="table stack">
                <thead><tr><th scope="col">Day</th><th scope="col">Low</th><th scope="col">High</th><th scope="col">Rain</th><th scope="col">Top gust</th><th scope="col">Models disagree</th></tr></thead>
                <tbody>
                  {days.map(d => (
                    <tr key={d.date}>
                      <th scope="row">{dateLabel(d.date)}</th>
                      <td data-label="Low" className="num">{temp(d.tempMin)}</td><td data-label="High" className="num">{temp(d.tempMax)}</td>
                      <td data-label="Rain" className="num">{rain(d.rainMm)}</td><td data-label="Top gust" className="num">{wind(d.gustMax)}</td>
                      <td data-label="Models disagree" className="num">{d.uncertainHours} of {d.hours} h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      {location.id > 0 && <div className="aside-grid"><Slot name="location.aside" slug={location.slug} locationId={location.id} /></div>}
      <SourceNote checkedAt={location.lastCheckedAt} />
    </>
  );
}
