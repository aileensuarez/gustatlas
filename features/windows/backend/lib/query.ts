import { isDemo } from '../../../../core/backend/demo.ts';
import type { Context } from '../../../../core/backend/http.ts';
import { getProfile, listProfiles, type Profile } from '../db.ts';
import { BLANK_RULES, readRules } from '../../rules.ts';
import type { Rules, Search } from './score.ts';

export type WindowQuery = { profile: Profile; rules: Rules; custom: boolean; days: number; search: Search };

// Reads ?profile=, rule overrides (wind, gust, rain, tmin, tmax, tpref, cloud, light), days, min and hours.
// Returns a message when the input is wrong.
export async function readWindowQuery(query: Context['query'], top: number): Promise<WindowQuery | string> {
  const slug = typeof query.profile === 'string' ? query.profile : 'running';
  // Demo: a profile made in the visitor's tab is not stored; it arrives as its limits and a name.
  const mine = isDemo() && typeof query.pname === 'string' ? query.pname.trim().slice(0, 60) : '';
  const profile = mine ? { id: 0, slug: 'tab', name: mine, isPreset: false, rules: BLANK_RULES } : (await getProfile(slug)) ?? (await listProfiles())[0];
  if (!profile) return 'No scoring profiles exist yet.';
  const rules = readRules(query, profile.rules);
  if (typeof rules === 'string') return rules;
  const custom = !mine && JSON.stringify(rules) !== JSON.stringify(profile.rules);
  const days = Math.min(7, Math.max(1, Math.floor(Number(query.days)) || 7));
  const minScore = Math.min(95, Math.max(30, Math.floor(Number(query.min)) || 60));
  const minHours = Math.min(12, Math.max(1, Math.floor(Number(query.hours)) || 2));
  return { profile, rules, custom, days, search: { minScore, minHours, top } };
}
