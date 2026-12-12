import { appPath } from '../../paths';
import { useState } from 'react';
import type { HomeData } from '../../backend/loaders/home';
import { useDemo } from '../demo';
import { placesParam, useTabPlaces } from '../tabPlaces';
import { useJson } from '../useJson';
import { Slot } from '../../../generated/slots';
import Icon from '../components/Icon';
import { Empty, Panel, SourceNote } from '../components/Parts';
import PlaceCards from '../components/PlaceCards';
import { stamp } from '../format';
import type { PageProps } from '../page';
import '../styles/weather.css';

export const metadata = {
  title: 'Live multi-model weather forecasts',
  description: 'Hourly forecasts from four weather models side by side, with model spread, forecast drift and the best windows for outdoor plans.',
};

export default function HomePage({ data }: PageProps<HomeData>) {
  // Demo: places added in this browser tab are fetched live and shown after the starter places.
  const demo = useDemo();
  const [retry, setRetry] = useState(0);
  const tab = useTabPlaces();
  const live = useJson<{ places: HomeData['places'] }>(demo && tab.places.length ? `/api/demo/places?places=${encodeURIComponent(placesParam(tab.places))}&retry=${retry}` : null);
  const mine = demo && live.state === 'ready' ? live.data.places.filter(p => tab.places.some(t => t.slug === p.location.slug)) : [];
  const places = [...data.places, ...mine];
  const waiting = places.filter(p => !p.outlook).length;
  const latest = places.map(p => p.location.lastCheckedAt).filter((v): v is string => !!v).sort().pop() ?? null;
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="live-dot" aria-hidden="true" />Live · four weather models</p>
          <h1>Four weather models. One honest forecast.</h1>
          <p className="lead">
            GustAtlas pulls hourly forecasts from ECMWF, NOAA GFS, DWD ICON and Canada GEM, then shows where they agree, where they drift and
            when the weather is actually good for what you want to do outside.
          </p>
          <div className="hero-actions">
            <a className="button" href={appPath("/windows")}><Icon name="calendar" />Find a good window</a>
            <a className="button ghost" href={appPath("/models")}><Icon name="layers" />Compare the models</a>
          </div>
        </div>
        <dl className="hero-stats">
          <div><dt><Icon name="pin" size={15} />Places tracked</dt><dd>{places.length}</dd></div>
          <div><dt><Icon name="layers" size={15} />Weather models</dt><dd>4</dd></div>
          <div><dt><Icon name="refresh" size={15} />Last refresh</dt><dd className="small">{latest ? stamp(latest) : 'in progress'}</dd></div>
        </dl>
      </section>

      <Panel title="Next 24 hours" icon="clock" id="places" note="Middle of the four models for each place." className="plain">
        {waiting > 0 && <Empty icon="refresh">Fetching live data from Open-Meteo. {waiting} {waiting === 1 ? 'place has' : 'places have'} no forecast yet; reload in a minute.</Empty>}
        <PlaceCards places={places} loading={demo && tab.places.length > 0 && live.state === 'loading'} />
        {demo && tab.places.length > 0 && <div className="form-foot">
          <button className="button ghost small" type="button" onClick={() => setRetry(value => value + 1)} disabled={live.state === 'loading'}><Icon name="refresh" size={15} />{live.state === 'loading' ? 'Loading added forecasts…' : 'Refresh added forecasts'}</button>
          {live.state === 'error' && <p role="status">Added forecasts could not be loaded. Please try again.</p>}
          {live.state === 'ready' && mine.length < tab.places.length && <p role="status">Some added forecasts are unavailable. Try refreshing them.</p>}
        </div>}
      </Panel>

      <Slot name="overview.after" />
      <SourceNote />
    </>
  );
}
