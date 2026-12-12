import { dayHour } from '../format';
import Icon, { type IconName } from './Icon';

export type Point = { t: number; v: number | null };
export type Series = { id: string; label: string; points: Point[] };

type Props = {
  title: string;
  unit: string;
  series: Series[];
  band?: { min: Point[]; max: Point[]; label: string };
  timeZone: string | null;
  height?: number;
  heading?: string;
  icon?: IconName;
};

const W = 640;
const PAD = { top: 14, right: 16, bottom: 36, left: 48 };

// Plain SVG line chart: one line per series, optional min-max band. Colors come from .series-N classes in theme.css.
export default function LineChart({ title, unit, series, band, timeZone, height = 240, heading, icon }: Props) {
  const all = [...series.flatMap(s => s.points), ...(band ? [...band.min, ...band.max] : [])];
  const values = all.map(p => p.v).filter((v): v is number => v !== null);
  if (!values.length) return <p className="muted">No data for this chart yet.</p>;
  const times = all.map(p => p.t);
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (hi - lo < 1) { lo -= 0.5; hi += 0.5; }
  const pad = (hi - lo) * 0.08;
  lo -= pad; hi += pad;
  const w = W - PAD.left - PAD.right;
  const h = height - PAD.top - PAD.bottom;
  const x = (t: number) => PAD.left + (t1 === t0 ? 0 : ((t - t0) / (t1 - t0)) * w);
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * h;
  const path = (points: Point[]) => {
    let d = '';
    let pen = false;
    for (const p of points) {
      if (p.v === null) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`;
      pen = true;
    }
    return d;
  };
  const area = band && (() => {
    const top = band.max.filter(p => p.v !== null);
    const bottom = band.min.filter(p => p.v !== null).reverse();
    if (!top.length || !bottom.length) return '';
    return `M${top.map(p => `${x(p.t).toFixed(1)},${y(p.v!).toFixed(1)}`).join('L')}L${bottom.map(p => `${x(p.t).toFixed(1)},${y(p.v!).toFixed(1)}`).join('L')}Z`;
  })();
  const yTicks = [0, 1, 2, 3].map(i => lo + ((hi - lo) * i) / 3);
  const hours = (t1 - t0) / 3_600_000;
  const every = hours > 96 ? 48 : hours > 36 ? 24 : 6;
  const xTicks: number[] = [];
  for (let t = Math.ceil(t0 / 3_600_000 / every) * every * 3_600_000; t <= t1; t += every * 3_600_000) xTicks.push(t);
  const id = `chart-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <figure className="chart">
      {heading && <figcaption className="chart-head"><strong>{icon && <Icon name={icon} size={17} />}{heading}</strong><span className="unit">{unit}</span></figcaption>}
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-labelledby={id}>
        <title id={id}>{title}</title>
        {yTicks.map(v => (
          <g key={v}>
            <line className="grid" x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} />
            <text className="tick" x={PAD.left - 6} y={y(v) + 4} textAnchor="end">{v.toFixed(Math.abs(hi - lo) < 10 ? 1 : 0)}</text>
          </g>
        ))}
        {xTicks.map(t => (
          <text key={t} className="tick" x={x(t)} y={height - 6} textAnchor="middle">{dayHour(t, timeZone)}</text>
        ))}
        {area && <path className="band" d={area} />}
        {series.map((s, i) => <path key={s.id} className={`line series-${i}`} d={path(s.points)} />)}
      </svg>
      <figcaption className="chart-foot">
        <ul className="legend">
          {band && <li><i className="swatch band-swatch" />{band.label}</li>}
          {series.map((s, i) => <li key={s.id}><i className={`swatch series-${i}`} />{s.label}</li>)}
        </ul>
      </figcaption>
    </figure>
  );
}
