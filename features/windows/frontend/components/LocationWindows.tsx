import { appPath } from '../../../../core/paths';
import { useState } from 'react';
import type { PlaceWindow } from '../../backend/lib/rank';
import { useDemo } from '../../../../core/frontend/demo';
import { placesParam, useTabPlaces } from '../../../../core/frontend/tabPlaces';
import { useJson } from '../../../../core/frontend/useJson';
import Icon from '../../../../core/frontend/components/Icon';
import { Panel } from '../../../../core/frontend/components/Parts';
import { profileParams, useTabProfiles } from '../tab';
import WindowItem from './WindowItem';
import '../styles/windows.css';

type Profiles = { profiles: Array<{ slug: string; name: string }> };
type Reply = { profile: { slug: string; name: string }; windows: PlaceWindow[] };

// Fills the "location.aside" spot: the best windows at this place.
export default function LocationWindows({ slug }: { slug: string }) {
  const [profile, setProfile] = useState('running');
  const demo = useDemo();
  const tab = useTabPlaces();
  const mine = useTabProfiles().profiles;
  const profiles = useJson<Profiles>('/api/profiles');
  // Demo: places and profiles made in this tab are sent along, so they take part. The server keeps neither.
  const places = demo && tab.places.length ? `&places=${encodeURIComponent(placesParam(tab.places))}` : '';
  const result = useJson<Reply>(`/api/windows?location=${encodeURIComponent(slug)}&${profileParams(profile, mine)}&top=4${places}`);
  return (
    <Panel title="Best windows here" icon="calendar" id="location-windows" className="aside"
      note={<label className="inline">For
        <select value={profile} onChange={event => setProfile(event.target.value)}>
          {profiles.state === 'ready' ? profiles.data.profiles.map(p => <option key={p.slug} value={p.slug}>{p.name}</option>) : <option value="running">Running</option>}
          {demo && mine.map(p => <option key={p.id} value={`tab:${p.id}`}>{p.name}</option>)}
        </select>
      </label>}>
      {result.state === 'loading' && <p className="muted" aria-busy="true">Ranking the next seven days…</p>}
      {result.state === 'error' && <p className="muted">Windows could not be loaded.</p>}
      {result.state === 'ready' && (result.data.windows.length
        ? <ol className="window-list">{result.data.windows.map(w => <WindowItem key={`${w.location.slug}${w.start}`} window={w} profile={result.data.profile.slug} profileName={result.data.profile.name} showPlace={false} saveable={false} />)}</ol>
        : <p className="muted">Nothing here scores well enough for {result.data.profile.name.toLowerCase()} this week.</p>)}
      <a className="more" href={appPath(`/windows?location=${encodeURIComponent(slug)}&${profileParams(profile, mine)}${places}`)}>Rank with your own rules<Icon name="arrow" size={15} /></a>
    </Panel>
  );
}
