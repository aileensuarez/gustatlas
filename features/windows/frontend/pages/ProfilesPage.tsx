import { appPath } from '../../../../core/paths';
import { useState, type FormEvent } from 'react';
import type { ProfilesData } from '../../backend/loaders/profiles';
import { locationHref } from '../../../../core/place';
import { useDemo } from '../../../../core/frontend/demo';
import { BLANK_RULES, readRules } from '../../rules';
import { MAX_TAB_PROFILES, profileQuery, useTabProfiles, useTabSaved } from '../tab';
import Icon from '../../../../core/frontend/components/Icon';
import { Empty, Meta, PageHeader, Panel, SourceNote } from '../../../../core/frontend/components/Parts';
import { dayHour, hourOnly } from '../../../../core/frontend/format';
import type { PageProps } from '../../../../core/frontend/page';
import '../styles/windows.css';

export const metadata = {
  title: 'Preferences and saved times',
  description: 'Set your preferred weather for outdoor activities and find the times you saved.',
};

const light = { day: 'Daylight', night: 'Dark sky', any: 'Any time' } as const;
const lightIcon = { day: 'sun', night: 'moon', any: 'clock' } as const;

export default function ProfilesPage({ data }: PageProps<ProfilesData>) {
  const demo = useDemo();
  const profilesHere = useTabProfiles();
  const savedHere = useTabSaved();
  const [message, setMessage] = useState('');
  const mine = demo ? profilesHere.profiles : [];
  const savedMine = demo ? savedHere.saved : [];
  const custom = demo ? mine.length : data.profiles.filter(p => !p.isPreset).length;
  const limit = demo ? MAX_TAB_PROFILES : data.maxCustom;

  // Demo: the profile is kept in this browser tab, not on the server.
  function addHere(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const name = String(body.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!name) return setMessage('Give the activity a name.');
    const rules = readRules(body, BLANK_RULES);
    if (typeof rules === 'string') return setMessage(rules);
    const made = profilesHere.add(name, rules);
    if (made === 'limit') return setMessage('This tab is full. Remove an activity you added first.');
    location.assign(appPath(`/windows?${profileQuery(made)}`));
  }
  const error = data.error;
  return (
    <>
      <PageHeader title="Preferences" icon="sliders"
        lead="Choose the weather you prefer for each activity, add your own activities, and keep track of the best times you’ve saved."
        meta={<><Meta icon="sliders">{data.profiles.length + mine.length} activities</Meta><Meta icon="bookmark">{data.saved.length + savedMine.length} saved times</Meta></>} />
      {(error || message) && <p className="notice" role="alert"><Icon name="alert" />{message || error}</p>}
      {data.done === 'saved' && <p className="notice ok" role="status"><Icon name="checkCircle" />Time saved.</p>}

      <Panel title="Weather preferences by activity" icon="sliders" id="profiles" flush>
        <div className="table-scroll">
          <table className="table stack">
            <thead><tr><th scope="col">Activity</th><th scope="col">Wind / gusts</th><th scope="col">Rain</th><th scope="col">Temperature</th><th scope="col">Cloud</th><th scope="col">Light</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {data.profiles.map(p => (
                <tr key={p.id}>
                  <th scope="row"><a href={appPath(`/windows?profile=${p.slug}`)}>{p.name}</a>{p.isPreset && <span className="chip">ready-made</span>}</th>
                  <td data-label="Wind / gusts" className="num">≤ {p.rules.maxWindKmh} / {p.rules.maxGustKmh} km/h</td>
                  <td data-label="Rain" className="num">≤ {p.rules.maxPrecipMm} mm/h</td>
                  <td data-label="Temperature" className="num">{p.rules.tempMinC}° to {p.rules.tempMaxC}° · best {p.rules.preferredTempC}°</td>
                  <td data-label="Cloud" className="num">{p.rules.maxCloudPct === null ? 'any' : `≤ ${p.rules.maxCloudPct}%`}</td>
                  <td data-label="Light"><span className="inline-icon"><Icon name={lightIcon[p.rules.light]} size={15} />{light[p.rules.light]}</span></td>
                  <td className="actions">{!p.isPreset && <form method="post" action={appPath(`/api/profiles/${p.id}/delete`)}><button className="button small danger" type="submit" aria-label={`Remove ${p.name}`}><Icon name="trash" size={15} />Remove</button></form>}</td>
                </tr>
              ))}
              {mine.map(p => (
                <tr key={p.id}>
                  <th scope="row"><a href={appPath(`/windows?${profileQuery(p)}`)}>{p.name}</a><span className="chip">this tab</span></th>
                  <td data-label="Wind / gusts" className="num">≤ {p.rules.maxWindKmh} / {p.rules.maxGustKmh} km/h</td>
                  <td data-label="Rain" className="num">≤ {p.rules.maxPrecipMm} mm/h</td>
                  <td data-label="Temperature" className="num">{p.rules.tempMinC}° to {p.rules.tempMaxC}° · best {p.rules.preferredTempC}°</td>
                  <td data-label="Cloud" className="num">{p.rules.maxCloudPct === null ? 'any' : `≤ ${p.rules.maxCloudPct}%`}</td>
                  <td data-label="Light"><span className="inline-icon"><Icon name={lightIcon[p.rules.light]} size={15} />{light[p.rules.light]}</span></td>
                  <td className="actions"><button className="button small danger" type="button" onClick={() => profilesHere.remove(p.id)} aria-label={`Remove ${p.name}`}><Icon name="trash" size={15} />Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Add an activity" icon="plus" id="new-profile" note={demo ? 'Demo: activities you add stay in this tab until you close it.' : 'Shared mode: anyone can add or remove custom activities.'}>
        {custom >= limit ? <Empty>The activity list is full. Remove one you added to make room.</Empty> : (
          <form className="form profile-form" method="post" action={appPath("/api/profiles")} onSubmit={demo ? addHere : undefined}>
            <div className="fields">
              <label>Activity name<input name="name" required maxLength={60} autoComplete="off" placeholder="Dog walk" /></label>
              <label>Light
                <select name="light" defaultValue="day"><option value="day">Daylight only</option><option value="night">Dark sky only</option><option value="any">Any time</option></select>
              </label>
              <label>Max wind<span className="unit-input"><input name="wind" inputMode="decimal" defaultValue="25" /><em>km/h</em></span></label>
              <label>Max gusts<span className="unit-input"><input name="gust" inputMode="decimal" defaultValue="40" /><em>km/h</em></span></label>
              <label>Rain tolerance<span className="unit-input"><input name="rain" inputMode="decimal" defaultValue="0.2" /><em>mm/h</em></span></label>
              <label>Max cloud cover<span className="unit-input"><input name="cloud" inputMode="decimal" placeholder="no limit" /><em>%</em></span></label>
              <label>Minimum temperature<span className="unit-input"><input name="tmin" inputMode="decimal" defaultValue="4" /><em>°C</em></span></label>
              <label>Maximum temperature<span className="unit-input"><input name="tmax" inputMode="decimal" defaultValue="24" /><em>°C</em></span></label>
              <label>Preferred temperature<span className="unit-input"><input name="tpref" inputMode="decimal" defaultValue="14" /><em>°C</em></span></label>
            </div>
            <div className="form-foot"><button className="button" type="submit"><Icon name="plus" />Save activity</button></div>
          </form>
        )}
      </Panel>

      <Panel title="Saved times" icon="bookmark" id="saved" flush note="Past times stay here until you remove them.">
        {!data.saved.length && !savedMine.length ? <Empty icon="bookmark">Nothing saved yet. Find a good time on the Windows page and select Save.</Empty> : (
          <div className="table-scroll">
            <table className="table stack">
              <thead><tr><th scope="col">When</th><th scope="col">Place</th><th scope="col">Activity</th><th scope="col">Score</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {data.saved.map(s => (
                  <tr key={s.id}>
                    <th scope="row">{dayHour(s.startsAt, s.location?.timezone ?? null)} – {hourOnly(s.endsAt, s.location?.timezone ?? null)}</th>
                    <td data-label="Place">{s.location ? <a href={appPath(`/locations/${s.location.slug}`)}>{s.location.name}</a> : 'removed'}</td>
                    <td data-label="Activity">{s.profile?.name ?? 'removed'}</td>
                    <td data-label="Score" className="num"><span className="chip level-low">{s.score}</span></td>
                    <td className="actions"><form method="post" action={appPath(`/api/saved-windows/${s.id}/delete`)}><button className="button small danger" type="submit" aria-label="Remove saved time"><Icon name="trash" size={15} />Remove</button></form></td>
                  </tr>
                ))}
                {savedMine.map(s => (
                  <tr key={s.id}>
                    <th scope="row">{dayHour(s.startsAt, s.location.timezone)} – {hourOnly(s.endsAt, s.location.timezone)}</th>
                    <td data-label="Place"><a href={appPath(locationHref(s.location))}>{s.location.name}</a></td>
                    <td data-label="Activity">{s.profileName}</td>
                    <td data-label="Score" className="num"><span className="chip level-low">{s.score}</span></td>
                    <td className="actions"><button className="button small danger" type="button" onClick={() => savedHere.remove(s.id)} aria-label="Remove saved time"><Icon name="trash" size={15} />Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <SourceNote />
    </>
  );
}
