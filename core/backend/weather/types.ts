// Shapes shared by the server and the pages. Pages import these as types only.
import { MODELS, VARIABLES, type ModelId, type Variable } from '../../weather.ts';
export { MODELS, VARIABLES };
export type { ModelId, Variable };

export type Values = Record<Variable, number | null>;

export type Location = {
  id: number;
  slug: string;
  name: string;
  country: string | null;
  latitude: number;
  longitude: number;
  timezone: string | null;
  isSeed: boolean;
  lastSuccessfulAt: string | null;
  lastCheckedAt: string | null;
  lastError: string | null;
  latestRunAt: string | null;
};

export type Spread = { min: number; max: number; median: number; spread: number; count: number };

// One hour across the latest run of every model.
export type ConsensusHour = {
  time: string;
  models: number;
} & Record<Variable, Spread | null>;

export type ModelHour = { model: ModelId; time: string } & Values;

export type RunHour = { model: ModelId; issuedAt: string; time: string } & Values;
