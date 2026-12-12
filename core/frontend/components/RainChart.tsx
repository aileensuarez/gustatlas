import { dayHour } from '../format';
import Icon from './Icon';

type Bar = { t: number; median: number | null; max: number | null };

// Hourly rain as bars: the solid bar is the middle model, the pale bar reaches the wettest model.
export default function RainChart({ title, bars, timeZone, height = 150, heading }: { title: string; bars: Bar[]; timeZone: string | null; height?: number; heading?: string }) {
  const top = Math.max(1, ...bars.map(b => b.max ?? 0));
  const W = 640;
  const left = 48, right = 16, topPad = 10, bottom = 30;
  const w = W - left - right, h = height - topPad - bottom;
  const slot = w / Math.max(1, bars.length);
  const id = `chart-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <figure className="chart">
      {heading && <figcaption className="chart-head"><strong><Icon name="drop" size={17} />{heading}</strong><span className="unit">mm per hour</span></figcaption>}
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-labelledby={id}>
        <title id={id}>{title}</title>
        <line className="grid" x1={left} x2={W - right} y1={topPad + h} y2={topPad + h} />
        <text className="tick" x={left - 6} y={topPad + 10} textAnchor="end">{top.toFixed(1)}</text>
        <text className="tick" x={left - 6} y={topPad + h} textAnchor="end">0</text>
        {bars.map((b, i) => {
          const bw = Math.max(1, slot - 1);
          const x = left + i * slot;
          const bar = (v: number | null, cls: string) => v ? <rect className={cls} x={x} width={bw} y={topPad + h - (v / top) * h} height={(v / top) * h} /> : null;
          return <g key={b.t}>{bar(b.max, 'rain-max')}{bar(b.median, 'rain-median')}</g>;
        })}
        {bars.map((b, i) => i % 24 === 0 && <text key={`l${b.t}`} className="tick" x={left + i * slot} y={height - 9} textAnchor="start">{dayHour(b.t, timeZone)}</text>)}
      </svg>
      <figcaption className="chart-foot"><ul className="legend"><li><i className="swatch rain-median-swatch" />Middle model</li><li><i className="swatch rain-max-swatch" />Wettest model</li></ul></figcaption>
    </figure>
  );
}
