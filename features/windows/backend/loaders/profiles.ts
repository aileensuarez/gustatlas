import type { Context } from '../../../../core/backend/http.ts';
import { listLocations } from '../../../../core/backend/weather/store.ts';
import { MAX_CUSTOM_PROFILES, listProfiles, listSaved, type Profile } from '../db.ts';

export type SavedView = {
  id: number; startsAt: string; endsAt: string; score: number;
  location: { slug: string; name: string; timezone: string | null } | null;
  profile: { slug: string; name: string } | null;
};

export type ProfilesData = { profiles: Profile[]; saved: SavedView[]; maxCustom: number; error: string | null; done: string | null };

export default async function load({ query }: Context): Promise<ProfilesData> {
  const [profiles, saved, locations] = await Promise.all([listProfiles(), listSaved(), listLocations()]);
  const view = (s: (typeof saved)[number]): SavedView => {
    const location = locations.find(l => l.id === s.locationId);
    const profile = profiles.find(p => p.id === s.profileId);
    return {
      id: s.id, startsAt: s.startsAt, endsAt: s.endsAt, score: s.score,
      location: location ? { slug: location.slug, name: location.name, timezone: location.timezone } : null,
      profile: profile ? { slug: profile.slug, name: profile.name } : null,
    };
  };
  return {
    profiles, saved: saved.map(view), maxCustom: MAX_CUSTOM_PROFILES,
    error: typeof query.error === 'string' ? query.error.slice(0, 160) : null,
    done: typeof query.done === 'string' ? query.done.slice(0, 40) : null,
  };
}
