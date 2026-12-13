import { appPath } from '../../paths';
import type { ReactNode } from 'react';
import type { Level } from '../../backend/weather/series';
import { stamp } from '../format';
import Icon, { type IconName } from './Icon';

const words: Record<Level, string> = { low: 'Models agree', medium: 'Some disagreement', high: 'Models disagree', limited: 'Limited model data' };
const levelIcon: Record<Level, IconName> = { low: 'checkCircle', medium: 'activity', high: 'alert', limited: 'info' };

export function Agreement({ level }: { level: Level }) {
  return <span className={`chip level-${level}`}><Icon name={levelIcon[level]} size={14} />{words[level]}</span>;
}

type HeadProps = { title: string; icon?: IconName; lead?: ReactNode; crumbs?: Array<{ label: string; href?: string }>; meta?: ReactNode; actions?: ReactNode };

// The top of every page: breadcrumb, icon tile, title, one-line intro, facts, and an optional action.
export function PageHeader({ title, icon, lead, crumbs, meta, actions }: HeadProps) {
  return (
    <header className="page-head">
      {crumbs && (
        <nav className="crumbs" aria-label="Breadcrumb">
          {crumbs.map((c, i) => <span key={c.label}>{i > 0 && <Icon name="arrow" size={12} />}{c.href ? <a href={appPath(c.href)}>{c.label}</a> : <span aria-current="page">{c.label}</span>}</span>)}
        </nav>
      )}
      <div className="page-head-row">
        <div className="page-head-main">
          <h1>{icon && <span className="tile" aria-hidden="true"><Icon name={icon} size={22} /></span>}{title}</h1>
          {lead && <p className="lead">{lead}</p>}
          {meta && <ul className="meta">{meta}</ul>}
        </div>
        {actions && <div className="page-head-actions">{actions}</div>}
      </div>
    </header>
  );
}

export const Meta = ({ icon, children }: { icon: IconName; children: ReactNode }) => <li><Icon name={icon} size={15} />{children}</li>;

// A titled block. Pass `flush` for tables and charts that should touch the edges.
export function Panel({ title, icon, note, id, flush, className, children }: { title?: string; icon?: IconName; note?: ReactNode; id?: string; flush?: boolean; className?: string; children: ReactNode }) {
  return (
    <section className={`panel${flush ? ' flush' : ''}${className ? ` ${className}` : ''}`} aria-labelledby={title ? id : undefined}>
      {title && (
        <header className="panel-head">
          <h2 id={id}>{icon && <Icon name={icon} size={18} />}{title}</h2>
          {note && <p className="muted">{note}</p>}
        </header>
      )}
      {children}
    </section>
  );
}

// Where the data comes from. Open-Meteo asks for attribution under CC BY 4.0.
export function SourceNote({ checkedAt }: { checkedAt?: string | null }) {
  return (
    <p className="source-note">
      <Icon name="info" size={15} />
      <span>
        Weather data by <a href="https://open-meteo.com/" rel="noopener">Open-Meteo.com</a> under <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>,
        combining ECMWF, NOAA GFS, DWD ICON and Environment Canada GEM model output. Free for non-commercial use. City search via <a href="https://www.geonames.org/">GeoNames</a> and Open-Meteo.
        {checkedAt !== undefined && <> Last checked {stamp(checkedAt)}.</>}
      </span>
    </p>
  );
}

export function Empty({ children, icon = 'info' }: { children: ReactNode; icon?: IconName }) {
  return <div className="empty"><Icon name={icon} size={20} /><p>{children}</p></div>;
}

// One small figure with an icon: used in cards and model tiles.
export const Stat = ({ icon, label, value }: { icon: IconName; label: string; value: string }) => (
  <div className="stat"><Icon name={icon} size={16} /><span className="stat-value">{value}</span><span className="stat-label">{label}</span></div>
);
