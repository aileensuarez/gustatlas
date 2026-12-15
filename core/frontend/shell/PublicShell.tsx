import ProjectFooter from './ProjectFooter';
import CopyrightYear from '../components/CopyrightYear';
import { appPath } from '../../paths';
import type { ReactNode } from 'react';
import NavLinks, { type NavItem } from './NavLinks';

type Props = { name: string; links: NavItem[]; current?: string; header?: ReactNode; footer?: ReactNode; children: ReactNode };

// Nav + footer for public pages. On phones the links become a bottom tab bar.
export default function PublicShell({ name, links, current, header, footer, children }: Props) {
  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <header className="bar">
        <nav aria-label="Main">
          <a className="brand" href={appPath("/")} aria-label={`${name} home`}>
            <svg className="brand-mark" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
              <rect width="32" height="32" rx="9" fill="currentColor" />
              <path d="M7 12h12a3 3 0 1 0-3-3M7 17h16a3.5 3.5 0 1 1-3.5 3.5M7 22h8" fill="none" stroke="var(--accent-ink)" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <span>{name}</span>
          </a>
          <div className="links"><NavLinks links={links} current={current} /></div>
          {header}
        </nav>
      </header>
      <main id="content" className="page" tabIndex={-1}>{children}</main>
      <footer className="foot">
        {footer}
        <ProjectFooter
          name={name}
          year={<CopyrightYear initialYear={new Date().getFullYear()} />}
          projectId="gustatlas"
          notesPath="/notes/comparing-weather-forecast-models-with-pern"
          about={{ label: "About the data", href: appPath("/about") }}
          privacyHref={appPath("/about#privacy")}
          projectLinks={[
            { label: "Forecast locations", href: appPath("/locations") },
          ]}
          sourceHref="https://github.com/aileensuarez/gustatlas"
        />
      </footer>
    </>
  );
}
