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

// Fills the "overview.after" spot: the best upcoming windows across every place, for the activity you pick.
export default function BestWindows() {
  const [profile, setProfile] = useState('running');
  const demo = useDemo();
  const tab = useTabPlaces();
  const mine = useTabProfiles().profiles;
  const profiles = useJson<Profiles>('/api/profiles');
  // Demo: places and profiles made in this tab are sent along, so they take part. The server keeps neither.
  const places = demo && tab.places.length ? `&places=${encodeURIComponent(placesParam(tab.places))}` : '';
  const result = useJson<Reply>(`/api/windows?location=all&${profileParams(profile, mine)}&top=5${places}`);
  return (
    <Panel title="Best windows this week" icon="calendar" id="best-windows" className="plain"
      note={<label className="inline">For
        <select value={profile} onChange={event => setProfile(event.target.value)}>
          {profiles.state === 'ready' ? profiles.data.profiles.map(p => <option key={p.slug} value={p.slug}>{p.name}</option>) : <option value="running">Running</option>}
          {demo && mine.map(p => <option key={p.id} value={`tab:${p.id}`}>{p.name}</option>)}
        </select>
      </label>}>
      {result.state === 'loading' && <p className="muted" aria-busy="true">Ranking the next seven days…</p>}
      {result.state === 'error' && <p className="muted">Windows could not be loaded.</p>}
      {result.state === 'ready' && (result.data.windows.length
        ? <ol className="window-list cols">{result.data.windows.map(w => <WindowItem key={`${w.location.slug}${w.start}`} window={w} profile={result.data.profile.slug} profileName={result.data.profile.name} saveable={false} />)}</ol>
        : <p className="muted">No hour scores well enough for {result.data.profile.name.toLowerCase()} in the next seven days. Loosen the rules to see more.</p>)}
      <a className="more" href={appPath(`/windows?${profileParams(profile, mine)}${places}`)}>Change the rules<Icon name="arrow" size={15} /></a>
    </Panel>
  );
}
