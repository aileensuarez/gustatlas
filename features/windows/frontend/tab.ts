import { useTabList } from '../../../core/frontend/tab';
import type { Rules } from '../backend/lib/score';

// Demo mode: profiles and saved windows a visitor makes stay in this browser tab, never in the database.
export type TabProfile = { id: string; name: string; rules: Rules };
export type TabSaved = {
  id: string; startsAt: string; endsAt: string; score: number; profileName: string;
  location: { slug: string; name: string; timezone: string | null };
};
export const MAX_TAB_PROFILES = 10;
export const MAX_TAB_SAVED = 30;
const NO_PROFILES: TabProfile[] = [];
const NO_SAVED: TabSaved[] = [];
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function useTabProfiles() {
  const [profiles, set] = useTabList<TabProfile>('gustatlas:tab:profiles', NO_PROFILES);
  return {
    profiles,
    add(name: string, rules: Rules): TabProfile | 'limit' {
      if (profiles.length >= MAX_TAB_PROFILES) return 'limit';
      const made = { id: newId(), name, rules };
      set([...profiles, made]);
      return made;
    },
    remove(id: string) { set(profiles.filter(p => p.id !== id)); },
  };
}

export function useTabSaved() {
  const [saved, set] = useTabList<TabSaved>('gustatlas:tab:saved', NO_SAVED);
  return {
    saved,
    add(item: Omit<TabSaved, 'id'>): 'ok' | 'limit' | 'storage' {
      if (saved.some(s => s.startsAt === item.startsAt && s.location.slug === item.location.slug && s.profileName === item.profileName)) return 'ok';
      if (saved.length >= MAX_TAB_SAVED) return 'limit';
      if (!set([...saved, { ...item, id: newId() }].sort((a, b) => a.startsAt.localeCompare(b.startsAt)))) return 'storage';
      return 'ok';
    },
    remove(id: string) { return set(saved.filter(s => s.id !== id)); },
  };
}

export const ruleQuery = (rules: Rules) => new URLSearchParams({
  wind: String(rules.maxWindKmh), gust: String(rules.maxGustKmh), rain: String(rules.maxPrecipMm), tmin: String(rules.tempMinC),
  tmax: String(rules.tempMaxC), tpref: String(rules.preferredTempC), light: rules.light, ...(rules.maxCloudPct === null ? {} : { cloud: String(rules.maxCloudPct) }),
}).toString();

// A profile from this tab goes to the server as its limits plus its name.
export const profileQuery = (p: TabProfile) => `profile=tab&pname=${encodeURIComponent(p.name)}&${ruleQuery(p.rules)}`;

// The choice in an activity menu is a ready-made profile's slug, or "tab:<id>" for one made in this tab.
export const profileParams = (choice: string, mine: TabProfile[]) => {
  const own = mine.find(p => `tab:${p.id}` === choice);
  return own ? profileQuery(own) : `profile=${encodeURIComponent(choice)}`;
};
