import type { ModelId, RunHour } from '../../../../core/backend/weather/types.ts';

import { METRICS, type Metric } from '../../content/metrics.ts';
export { METRICS };
export type { Metric };

export type Change = {
  model: ModelId;
  time: string; // the hour being forecast
  runs: number; // how many stored runs cover it
  firstIssuedAt: string;
  lastIssuedAt: string;
  first: number;
  last: number;
  delta: number; // newest minus oldest
};

export type RunSummary = { model: ModelId; runs: number; firstIssuedAt: string; lastIssuedAt: string };

// How many distinct runs are stored per model.
export function runSummaries(rows: RunHour[]): RunSummary[] {
  const byModel = new Map<ModelId, Set<string>>();
  for (const r of rows) byModel.set(r.model, (byModel.get(r.model) ?? new Set()).add(r.issuedAt));
  return [...byModel].map(([model, set]) => {
    const issued = [...set].sort();
    return { model, runs: issued.length, firstIssuedAt: issued[0]!, lastIssuedAt: issued[issued.length - 1]! };
  }).sort((a, b) => a.model.localeCompare(b.model));
}

// For every model and target hour that several runs forecast, how the newest run differs from the oldest.
// Only runs issued before the hour count (a "forecast" made after the fact is not one).
export function changes(rows: RunHour[], metric: Metric, horizonHours = 72, now = new Date()): Change[] {
  const limit = now.getTime() + horizonHours * 3_600_000;
  const groups = new Map<string, RunHour[]>();
  for (const r of rows) {
    const t = Date.parse(r.time);
    if (r[metric] === null || t < now.getTime() - 3_600_000 || t > limit || Date.parse(r.issuedAt) >= t) continue;
    const key = `${r.model}|${r.time}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const out: Change[] = [];
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    group.sort((a, b) => a.issuedAt.localeCompare(b.issuedAt));
    const first = group[0]!;
    const last = group[group.length - 1]!;
    out.push({
      model: first.model, time: first.time, runs: group.length, firstIssuedAt: first.issuedAt, lastIssuedAt: last.issuedAt,
      first: first[metric]!, last: last[metric]!, delta: last[metric]! - first[metric]!,
    });
  }
  return out;
}

export const biggest = (list: Change[], count: number) => [...list].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, count);

export type Trace = { model: ModelId; points: Array<{ issuedAt: string; value: number }> };

// The value each run gave for one target hour, oldest run first.
export function trace(rows: RunHour[], metric: Metric, time: string): Trace[] {
  const byModel = new Map<ModelId, Trace['points']>();
  for (const r of rows) {
    if (r.time !== time || r[metric] === null || Date.parse(r.issuedAt) >= Date.parse(time)) continue;
    byModel.set(r.model, [...(byModel.get(r.model) ?? []), { issuedAt: r.issuedAt, value: r[metric]! }]);
  }
  return [...byModel].map(([model, points]) => ({ model, points: points.sort((a, b) => a.issuedAt.localeCompare(b.issuedAt)) }));
}
