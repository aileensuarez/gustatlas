import { appPath } from '../../../../core/paths';
import type { WindowsData } from '../../backend/loaders/windows';
import Icon from '../../../../core/frontend/components/Icon';
import { Empty, Meta, PageHeader, Panel, SourceNote } from '../../../../core/frontend/components/Parts';
import type { Metadata, PageProps } from '../../../../core/frontend/page';
import { ActivityField, LocationField, TabPlacesField } from '../components/TabFields';
import WindowItem from '../components/WindowItem';
import WindowSaveFeedback from '../components/WindowSaveFeedback';
import '../styles/windows.css';

export const meta = ({ data }: { data: unknown }): Metadata => ({
  title: 'Best weather times for outdoor activities',
  indexable: (data as WindowsData | null)?.indexable === true,
  description: 'Rank the best upcoming hours for running, cycling, picnics, hiking or stargazing, with your own limits for wind, rain and temperature.',
});

export default function WindowsPage({ data }: PageProps<WindowsData>) {
  const { profiles, locations, place, profile, rules, custom, days, search, windows, error } = data;
  return (
    <WindowSaveFeedback>
      <PageHeader title="Best weather times for outdoor activities" icon="calendar"
        lead="Find consecutive hours that fit your weather limits. Rankings use the highest available forecasts for wind, gusts, precipitation and cloud, the median temperature, and your daylight preference."
        meta={profile ? <><Meta icon="sliders">{profile.name}{custom ? ' (custom limits)' : ''}</Meta><Meta icon="pin">{place === 'all' ? 'All locations' : locations.find(l => l.slug === place)?.name}</Meta></> : undefined} />
      {data.stalePlaces > 0 && <p className="notice" role="status">{data.stalePlaces} {data.stalePlaces === 1 ? "location was" : "locations were"} skipped because no successful forecast fetch was recorded in the last three hours.</p>}
      {error && <p className="notice" role="alert"><Icon name="alert" />{error}</p>}
      <div className="split">
        <form className="rules" method="get" aria-label="Weather preferences">
          <fieldset>
            <legend><Icon name="sliders" size={16} />Activity and place</legend>
            <ActivityField profiles={profiles} current={profile?.slug ?? ''} name={profile?.name ?? ''} />
            <LocationField locations={locations} current={place} />
            <TabPlacesField />
          </fieldset>
          <fieldset>
            <legend><Icon name="wind" size={16} />Weather limits{custom && <span className="chip">custom</span>}</legend>
            <label>Max wind<span className="unit-input"><input name="wind" inputMode="decimal" defaultValue={rules?.maxWindKmh} /><em>km/h</em></span></label>
            <label>Max gusts<span className="unit-input"><input name="gust" inputMode="decimal" defaultValue={rules?.maxGustKmh} /><em>km/h</em></span></label>
            <label>Rain tolerance<span className="unit-input"><input name="rain" inputMode="decimal" defaultValue={rules?.maxPrecipMm} /><em>mm/h</em></span></label>
            <label>Max cloud cover<span className="unit-input"><input name="cloud" inputMode="decimal" placeholder="no limit" defaultValue={rules?.maxCloudPct ?? ''} /><em>%</em></span></label>
            <label>Lowest temp<span className="unit-input"><input name="tmin" inputMode="decimal" defaultValue={rules?.tempMinC} /><em>°C</em></span></label>
            <label>Highest temp<span className="unit-input"><input name="tmax" inputMode="decimal" defaultValue={rules?.tempMaxC} /><em>°C</em></span></label>
            <label className="full">Preferred temp<span className="unit-input"><input name="tpref" inputMode="decimal" defaultValue={rules?.preferredTempC} /><em>°C</em></span></label>
            <label className="full">Light
              <select name="light" defaultValue={rules?.light}><option value="day">Daylight only</option><option value="night">Dark sky only</option><option value="any">Any time</option></select>
            </label>
          </fieldset>
          <fieldset>
            <legend><Icon name="clock" size={16} />Search options</legend>
            <label>Days ahead<input name="days" type="number" min={1} max={7} defaultValue={days} /></label>
            <label>Minimum score<input name="min" type="number" min={30} max={95} defaultValue={search?.minScore} /></label>
            <label className="full">Minimum length<span className="unit-input"><input name="hours" type="number" min={1} max={12} defaultValue={search?.minHours} /><em>hours</em></span></label>
          </fieldset>
          <div className="form-foot">
            <button className="button" type="submit"><Icon name="search" />Find best times</button>
            <a className="button ghost" href={appPath("/windows")}>Reset</a>
          </div>
          <a className="more" href={appPath("/profiles")}>Manage activity preferences<Icon name="arrow" size={15} /></a>
        </form>

        <div className="results">
          <Panel title={windows.length ? `Top ${windows.length} windows` : 'Windows'} icon="calendar" id="results" className="plain">
            {profile && !error && (windows.length
              ? <ol className="window-list">{windows.map(w => <WindowItem key={`${profile.slug}:${w.location.slug}:${w.start}`} window={w} serverSavedId={data.saved.find(s => s.locationId === w.location.id && s.profileId === profile.id && s.startsAt === w.start)?.id ?? null} profile={profile.slug} profileName={profile.name} showPlace={place === 'all'} />)}</ol>
              : <Empty>No run of {search?.minHours} or more hours scores {search?.minScore} or higher in the next {days} {days === 1 ? 'day' : 'days'}. Some hours may have insufficient model data to rank.</Empty>)}
          </Panel>
        </div>
      </div>
      <p>These are planning scores. Check local forecasts and official warnings before heading out.</p>
      <SourceNote />
    </WindowSaveFeedback>
  );
}
