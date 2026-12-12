import { useEffect, useState } from 'react';
import type { Location } from '../../../../core/backend/weather/types';
import { useDemo } from '../../../../core/frontend/demo';
import { placesParam, useTabPlaces } from '../../../../core/frontend/tabPlaces';
import type { Profile } from '../../backend/db';
import type { Rules } from '../../backend/lib/score';
import { useTabProfiles } from '../tab';

// Fill the limits fields of the ranking form from a profile.
function fill(form: HTMLFormElement | null, rules: Rules) {
  const set = (name: string, value: string) => { const field = form?.elements.namedItem(name); if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value = value; };
  set('wind', String(rules.maxWindKmh)); set('gust', String(rules.maxGustKmh)); set('rain', String(rules.maxPrecipMm));
  set('cloud', rules.maxCloudPct === null ? '' : String(rules.maxCloudPct)); set('tmin', String(rules.tempMinC));
  set('tmax', String(rules.tempMaxC)); set('tpref', String(rules.preferredTempC)); set('light', rules.light);
}

// The activity menu, with the profiles made in this tab after the ready-made ones.
export function ActivityField({ profiles, current, name }: { profiles: Profile[]; current: string; name: string }) {
  const demo = useDemo();
  const mine = useTabProfiles().profiles;
  const [value, setValue] = useState(current); // a profile slug, or "tab:<id>"
  useEffect(() => {
    if (current !== 'tab') return;
    const found = mine.find(p => p.name === name);
    if (found) setValue(`tab:${found.id}`);
  }, [current, name, mine]);
  const chosen = mine.find(p => `tab:${p.id}` === value);
  return (
    <label>Activity
      <select value={value} onChange={event => {
        setValue(event.target.value);
        const own = mine.find(p => `tab:${p.id}` === event.target.value);
        if (own) fill(event.target.form, own.rules);
      }}>
        {profiles.map(p => <option key={p.id} value={p.slug}>{p.name}</option>)}
        {demo && mine.length > 0 && <optgroup label="Made in this tab">{mine.map(p => <option key={p.id} value={`tab:${p.id}`}>{p.name}</option>)}</optgroup>}
      </select>
      <input type="hidden" name="profile" value={chosen ? 'tab' : value} />
      {chosen && <input type="hidden" name="pname" value={chosen.name} />}
    </label>
  );
}

// The place menu, with the places added in this tab after the starter ones.
export function LocationField({ locations, current }: { locations: Location[]; current: string }) {
  const demo = useDemo();
  const tab = useTabPlaces();
  const [value, setValue] = useState(current);
  const extra = demo ? tab.places.filter(t => !locations.some(l => l.slug === t.slug)) : [];
  return (
    <label>Location
      <select name="location" value={value} onChange={event => setValue(event.target.value)}>
        <option value="all">All locations</option>
        {locations.map(l => <option key={l.id || l.slug} value={l.slug}>{l.name}</option>)}
        {extra.length > 0 && <optgroup label="Added in this tab">{extra.map(p => <option key={p.slug} value={p.slug}>{p.name}</option>)}</optgroup>}
      </select>
    </label>
  );
}

// Tells the server which places this tab added, so "All locations" includes them.
export function TabPlacesField() {
  const demo = useDemo();
  const tab = useTabPlaces();
  return demo && tab.places.length > 0 ? <input type="hidden" name="places" value={placesParam(tab.places)} /> : null;
}
