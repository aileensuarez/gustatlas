import { appPath } from '../../../../core/paths';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import type { PlaceWindow } from '../../backend/lib/rank';
import { locationHref } from '../../../../core/place';
import { useDemo } from '../../../../core/frontend/demo';
import { useTabSaved } from '../tab';
import { useWindowSaveFeedback } from './WindowSaveFeedback';
import Icon from '../../../../core/frontend/components/Icon';
import { Agreement } from '../../../../core/frontend/components/Parts';
import { dayHour, hourOnly } from '../../../../core/frontend/format';
import '../styles/windows.css';

const limits: Record<string, string> = {
  wind: 'held back by wind', gusts: 'held back by gusts', rain: 'held back by rain risk', temperature: 'held back by temperature',
  cloud: 'held back by cloud cover', light: 'held back by light',
};

type Props = { window: PlaceWindow; profile: string; profileName?: string; showPlace?: boolean; saveable?: boolean; serverSavedId?: number | null };

// One ranked window. The score ring fills with the score. Save is a plain form, so it works without scripts.
export default function WindowItem({ window: w, profile, profileName, showPlace = true, saveable = true, serverSavedId = null }: Props) {
  const demo = useDemo();
  const mine = useTabSaved();
  const tz = w.location.timezone;
  const notify = useWindowSaveFeedback();
  const [pending, setPending] = useState(false);
  const [stored, setStored] = useState<number | null>(serverSavedId);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const tabRecord = mine.saved.find(s => s.startsAt === w.start && s.location.slug === w.location.slug && s.profileName === (profileName ?? profile));
  const saved = demo ? !!tabRecord : stored !== null;
  const endpoint = !demo && stored !== null ? `/api/saved-windows/${stored}/delete` : '/api/saved-windows';
  const saveHere = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setError('');
    const failed = (message: string) => { setError(message); notify(message, true); };
    if (demo) {
      if (tabRecord) {
        if (!mine.remove(tabRecord.id)) return failed('Your browser could not remove this window. Allow session storage and try again.');
        notify(`${w.location.name} window removed from saved.`);
        return;
      }
      const done = mine.add({ startsAt: w.start, endsAt: w.end, score: w.score, profileName: profileName ?? profile, location: { slug: w.location.slug, name: w.location.name, timezone: tz } });
      if (done === 'limit') return failed('This tab has too many saved windows. Remove some from Preferences first.');
      if (done === 'storage') return failed('Your browser could not save this window. Allow session storage and try again.');
      notify(`${w.location.name} window saved in this tab.`);
      return;
    }
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch(appPath(endpoint), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: controller.signal });
      const result = await response.json() as { error?: string; id?: number };
      if (!response.ok && !(saved && response.status === 404)) throw new Error(result.error ?? 'Could not update this window. Try again.');
      if (!saved && !Number.isSafeInteger(result.id)) throw new Error('Could not confirm the save. Refresh and try again.');
      setStored(saved ? null : result.id!);
      notify(saved ? `${w.location.name} window removed from saved.` : `${w.location.name} window saved.`);
    } catch (error) {
      if (!controller.signal.aborted) failed(error instanceof Error ? error.message : 'Could not save this window. Try again.');
    } finally { if (!controller.signal.aborted) setPending(false); }
  };
  const tone = w.score >= 80 ? 'great' : w.score >= 65 ? 'good' : 'fair';
  return (
    <li className="window-item" data-saved={saved || undefined}>
      <span className={`score ${tone}`} style={{ '--score': w.score } as CSSProperties} role="img" aria-label={`Score ${w.score} out of 100`}><b>{w.score}</b></span>
      <div className="window-body">
        <strong className="window-when">
          {showPlace && <a href={appPath(locationHref(w.location))}>{w.location.name}</a>}
          <span><Icon name="clock" size={15} />{dayHour(w.start, tz)} – {hourOnly(w.end, tz)}</span>
        </strong>
        <span className="window-tags">
          <span className="chip">{w.hours} {w.hours === 1 ? 'hour' : 'hours'}</span>
          <Agreement level={w.level} />
          {w.limit && <span className="muted">{limits[w.limit]}</span>}
        </span>
      </div>
      {saveable && (
        <form method="post" action={appPath(endpoint)} onSubmit={saveHere}>
          <input type="hidden" name="location" value={w.location.slug} />
          <input type="hidden" name="profile" value={profile} />
          <input type="hidden" name="start" value={w.start} />
          <input type="hidden" name="end" value={w.end} />
          <input type="hidden" name="score" value={w.score} />
          <button className={`button small${saved ? " saved" : ""}`} type="submit" disabled={pending} aria-pressed={saved} title={saved ? "Remove from saved windows" : "Save window"} aria-label={`${saved ? "Unsave" : "Save"} ${w.location.name} window starting ${dayHour(w.start, tz)}`}><Icon name={saved ? "checkCircle" : "bookmark"} size={15} />{pending ? (saved ? "Removing…" : "Saving…") : saved ? "Saved" : "Save"}</button>
          {error && <span className="window-save-error">{error}</span>}
        </form>
      )}
    </li>
  );
}
