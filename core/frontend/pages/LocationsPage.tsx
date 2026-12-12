import { appPath } from '../../paths';
import { useState, type FormEvent } from 'react';
import type { LocationsData } from '../../backend/loaders/locations';
import { locationHref, readPlace } from '../../place';
import Icon from '../components/Icon';
import CitySearch from '../components/CitySearch';
import { useAddLocation } from '../useAddLocation';
import { Empty, Meta, PageHeader, Panel, SourceNote } from '../components/Parts';
import { useDemo } from '../demo';
import { coords, stamp } from '../format';
import type { PageProps } from '../page';
import { MAX_TAB_PLACES, useTabPlaces } from '../tabPlaces';
import '../styles/weather.css';

export const metadata = {
  title: 'Locations',
  description: 'The places GustAtlas tracks. Search for a city or add coordinates to see its forecast.',
};

export default function LocationsPage({ data }: PageProps<LocationsData>) {
  const demo = useDemo();
  const tab = useTabPlaces();
  const addLocation = useAddLocation(data.locations);
  const [message, setMessage] = useState('');
  const mine = demo ? tab.places : [];
  const total = data.locations.length + mine.length;
  const room = demo ? MAX_TAB_PLACES - mine.length : data.max - data.locations.length;

  // Demo: the place is kept in this browser tab, not on the server.
  function addHere(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const place = readPlace(Object.fromEntries(new FormData(event.currentTarget)));
    if (typeof place === 'string') return setMessage(place);
    const added = tab.add(place);
    if (added === 'duplicate') return setMessage('A place at those coordinates is already in this tab.');
    if (added === 'storage') return setMessage('Allow session storage to add a location to this tab.');
    if (added === 'limit') return setMessage('This tab is full. Remove a place you added first.');
    location.assign(appPath(locationHref(added)));
  }

  return (
    <>
      <PageHeader title="Locations" icon="pin" lead={<>Every place is fetched from Open-Meteo on a schedule. Search for a city or add coordinates; there is room for {demo ? MAX_TAB_PLACES : data.max} {demo ? 'in this tab' : 'in total'}.</>}
        meta={<Meta icon="globe">{demo ? `${data.locations.length} starter places, ${mine.length} in this tab` : `${total} of ${data.max} places`}</Meta>} />
      {data.error && <p className="notice" role="alert"><Icon name="alert" />{data.error}</p>}
      <Panel flush>
        <div className="table-scroll">
          <table className="table stack">
            <thead><tr><th scope="col">Place</th><th scope="col">Coordinates</th><th scope="col">Time zone</th><th scope="col">Last checked</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {data.locations.map(l => (
                <tr key={l.id}>
                  <th scope="row"><a href={appPath(`/locations/${l.slug}`)}>{l.name}</a>{l.country && <span className="muted"> · {l.country}</span>}</th>
                  <td data-label="Coordinates" className="num">{coords(l.latitude, l.longitude)}</td>
                  <td data-label="Time zone">{l.timezone ?? '–'}</td>
                  <td data-label="Last checked">{l.lastError ? <span className="chip level-high" title="The last refresh failed; it will be retried"><Icon name="alert" size={14} />refresh failed</span> : stamp(l.lastCheckedAt)}</td>
                  <td className="actions">
                    {l.isSeed ? <span className="chip">starter</span> : (
                      <form method="post" action={appPath(`/api/locations/${l.slug}/delete`)}><button className="button small danger" type="submit" aria-label={`Remove ${l.name}`}><Icon name="trash" size={15} />Remove</button></form>
                    )}
                  </td>
                </tr>
              ))}
              {mine.map(p => (
                <tr key={p.slug}>
                  <th scope="row"><a href={appPath(locationHref(p))}>{p.name}</a>{p.country && <span className="muted"> · {p.country}</span>}</th>
                  <td data-label="Coordinates" className="num">{coords(p.latitude, p.longitude)}</td>
                  <td data-label="Time zone">–</td>
                  <td data-label="Last checked">live when opened</td>
                  <td className="actions">
                    <span className="chip">this tab</span>{' '}
                    <button className="button small danger" type="button" onClick={() => tab.remove(p.slug)} aria-label={`Remove ${p.name}`}><Icon name="trash" size={15} />Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Find a city" icon="search">
        <CitySearch onChoose={async city => { const added = await addLocation(city); location.assign(appPath(locationHref(added))); }} />
        <p className="muted">{demo ? 'Demo: added locations stay in this tab, not in the shared database.' : 'Selected locations are added to the shared list.'}</p>
      </Panel>
      <Panel title="Add by coordinates" icon="plus" id="add" note="Coordinates are rounded and snapped to the weather model grid.">
        {room <= 0 ? <Empty>{demo ? 'This tab is full. Remove a place you added to make room.' : 'The list is full. Remove a place you added to make room.'}</Empty> : (
          <form className="form" method="post" action={appPath("/api/locations")} onSubmit={demo ? addHere : undefined}>
            <div className="fields">
              <label>Name<input name="name" required maxLength={80} autoComplete="off" placeholder="Porto" /></label>
              <label>Country (optional)<input name="country" maxLength={60} autoComplete="off" placeholder="Portugal" /></label>
              <label>Latitude<input name="latitude" required inputMode="decimal" placeholder="41.1496" /></label>
              <label>Longitude<input name="longitude" required inputMode="decimal" placeholder="-8.6109" /></label>
            </div>
            {demo && message && <p className="notice" role="alert"><Icon name="alert" />{message}</p>}
            <div className="form-foot">
              <button className="button" type="submit"><Icon name="plus" />{demo ? 'Add and show forecast' : 'Add and fetch forecast'}</button>
              <p className="muted">{demo ? 'Demo: places you add stay in this browser tab and are erased when it closes.' : 'Shared demo: anyone can add or remove added places.'}</p>
            </div>
          </form>
        )}
      </Panel>
      <SourceNote />
    </>
  );
}
