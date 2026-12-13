import { forecastIsStale } from '../../weather';
import { appPath } from '../../paths';
import { useEffect, useRef, useState } from 'react';
import type { HomeData } from '../../backend/loaders/home';
import { locationHref, type PlaceInput } from '../../place';
import { useDemo } from '../demo';
import { useTabList } from '../tab';
import { useTabPlaces } from '../tabPlaces';
import { useAddLocation } from '../useAddLocation';
import { coords, rain, temp, wind } from '../format';
import Icon from './Icon';
import CitySearch from './CitySearch';
import { Agreement, Stat } from './Parts';
import { LocationLookupError, requestNearbyPosition, type LocationFailure } from '../geolocation';
import '../styles/weather.css';

const EMPTY_SELECTION: string[] = [];
type Status = 'idle' | 'asking' | LocationFailure;

// A selected coordinate/city is fetched, never replaced with the nearest maintained city.
export default function PlaceCards({ places, loading = false }: { places: HomeData['places']; loading?: boolean }) {
  const demo = useDemo();
  const tab = useTabPlaces();
  const addLocation = useAddLocation(places.map(p => p.location));
  const [selection, setSelection] = useTabList<string>('gustatlas:tab:selected-location', EMPTY_SELECTION);
  const selected = selection[0];
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const attempt = useRef(0);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    // Retire the earlier nearest-city setting; new demo locations use tab storage only.
    try { localStorage.removeItem('gustatlas.here'); } catch { /* storage may be blocked */ }
    return () => { attempt.current++; controller.current?.abort(); };
  }, []);
  const show = async (place: PlaceInput) => {
    controller.current?.abort();
    const request = new AbortController(); controller.current = request;
    const added = await addLocation(place, request.signal);
    if (request.signal.aborted) return;
    if (!demo) { location.assign(appPath(locationHref(added))); return; }
    if (!setSelection([added.slug])) throw new Error('Your browser could not remember this selection. Allow session storage and try again.');
    setStatus('idle'); setError('');
  };
  const locate = async () => {
    const current = ++attempt.current;
    setStatus('asking'); setError('');
    try {
      const point = await requestNearbyPosition(navigator.geolocation);
      if (current !== attempt.current) return;
      await show({ name: 'My location', country: null, latitude: point.lat, longitude: point.lon });
    } catch (error) {
      if (current !== attempt.current) return;
      if (error instanceof LocationLookupError) setStatus(error.reason);
      else { setStatus('idle'); setError(error instanceof Error ? error.message : 'Could not load this location. Try again.'); }
    }
  };
  const chooseCity = async (place: PlaceInput) => { attempt.current++; setStatus('idle'); await show(place); };
  const clear = () => { attempt.current++; controller.current?.abort(); setSelection([]); setStatus('idle'); setError(''); };
  const active = places.find(p => p.location.slug === selected);
  const waiting = tab.places.find(p => p.slug === selected);
  const ordered = active ? [active, ...places.filter(p => p !== active)] : places;
  const messages: Record<LocationFailure, string> = {
    denied: 'Location is blocked. Allow it in your browser settings or search for a city below.',
    unsupported: 'This browser cannot share a location. Search for a city below.',
    unavailable: 'Your browser could not determine your location. Check Location Services or search for a city below.',
    timeout: 'Your browser took too long to find your location. Try again or search for a city below.',
  };
  return <>
    <div className="location-picker">
      <div className="locate">
        <button className="button small" type="button" onClick={locate} disabled={status === 'asking'}><Icon name="pin" size={15} />{status === 'asking' ? 'Finding your weather…' : 'Use my location'}</button>
        {selected && <button className="button ghost small" type="button" onClick={clear}>Clear selection</button>}
        <p className="muted">To fetch weather, rounded coordinates are sent to our server and Open-Meteo. {demo ? 'Added locations stay in this tab, not in the database.' : 'New locations are added to the shared list.'}</p>
        <p role="status" aria-live="polite">{error || (status !== 'idle' && status !== 'asking' ? messages[status] : active ? `Showing the forecast for ${active.location.name}.` : waiting ? loading ? `Loading the forecast for ${waiting.name}…` : `Could not load the forecast for ${waiting.name}. Try the forecast refresh below.` : '')}</p>
      </div>
      <CitySearch onChoose={chooseCity} />
    </div>
      <ul className="cards">
        {ordered.map(({ location, outlook }) => {
          const near = location.slug === selected;
          return (
            <li key={location.slug}>
              <a className={`card${near ? ' near' : ''}`} href={appPath(locationHref(location))}>
                {near && <span className="near-tag"><Icon name="pin" size={13} />Selected location</span>}
                <span className="card-head">
                  <span className="card-title"><Icon name="pin" size={15} />{location.name}</span>
                  <span className="muted">{location.country ?? coords(location.latitude, location.longitude)}</span>
                </span>
                {outlook ? (
                  <>
                    <span className="card-temp">
                      <span className="big">{temp(outlook.nowTemp)}</span>
                      <span className="card-range"><Icon name="thermometer" size={14} />{temp(outlook.tempMin)} to {temp(outlook.tempMax)}</span>
                    </span>
                    <span className="stats">
                      <Stat icon="drop" label="rain" value={rain(outlook.rainMm)} />
                      <Stat icon="wind" label="top gust" value={wind(outlook.gustMax)} />
                    </span>
                    <span className="card-foot">{location.lastError || forecastIsStale(location) ? <span className="chip level-high">Older forecast</span> : <Agreement level={outlook.level} />}<Icon name="arrow" size={16} /></span>
                  </>
                ) : (
                  <span className="muted">Waiting for the first forecast…</span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
  </>;
}
