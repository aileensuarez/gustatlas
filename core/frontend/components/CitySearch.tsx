import { appPath } from '../../paths';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { PlaceInput } from '../../place';
import Icon from './Icon';

type City = PlaceInput & { region: string | null };
export default function CitySearch({ onChoose }: { onChoose: (city: PlaceInput) => Promise<void> }) {
  const [query, setQuery] = useState('');
  const [cities, setCities] = useState<City[]>([]);
  const [state, setState] = useState<'idle' | 'searching' | 'ready' | 'adding'>('idle');
  const [message, setMessage] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const search = async (event: FormEvent) => {
    event.preventDefault();
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    setState('searching'); setMessage(''); setCities([]);
    try {
      const response = await fetch(appPath(`/api/cities?q=${encodeURIComponent(query.trim())}`), { signal: controller.signal });
      const result = await response.json() as { cities?: City[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? 'City search is unavailable. Try again.');
      if (controller.signal.aborted) return;
      setCities(result.cities ?? []); setState('ready');
      setMessage(result.cities?.length ? 'Choose the city you mean below.' : 'No cities found. Try a nearby city or add the country name.');
    } catch (error) {
      if (!controller.signal.aborted) { setState('idle'); setMessage(error instanceof Error ? error.message : 'City search failed. Try again.'); }
    }
  };
  const choose = async (city: City) => {
    setState('adding'); setMessage('Adding location…');
    try { await onChoose(city); setState('idle'); setCities([]); setMessage(`${city.name} selected.`); }
    catch (error) { setState('ready'); setMessage(error instanceof Error ? error.message : 'Could not add this city. Try again.'); }
  };
  return <section className="city-search" aria-label="Find a city">
    <form className="city-search-form" onSubmit={search}>
      <label>Search for a city<input type="search" value={query} onChange={event => { request.current?.abort(); setQuery(event.target.value); setCities([]); setMessage(''); setState('idle'); }} minLength={2} maxLength={80} required placeholder="City or city, country" autoComplete="off" disabled={state === 'adding'} /></label>
      <button className="button" type="submit" disabled={state === 'searching' || state === 'adding'}><Icon name="search" />{state === 'searching' ? 'Searching…' : 'Search cities'}</button>
    </form>
    <p className="muted">City search uses Open-Meteo and GeoNames.</p>
    <p role="status" aria-live="polite">{message}</p>
    {!!cities.length && <ul className="city-search-results">{cities.map(city => <li key={`${city.latitude}:${city.longitude}`}><button className="button ghost" type="button" onClick={() => void choose(city)} disabled={state === 'adding'}><Icon name="pin" size={16} /><span><strong>{city.name}</strong><span>{[city.region, city.country].filter(Boolean).join(', ')}</span></span><span>Show forecast</span></button></li>)}</ul>}
  </section>;
}
