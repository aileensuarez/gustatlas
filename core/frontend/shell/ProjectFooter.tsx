import type { ReactNode } from 'react';
import './ProjectFooter.css';

// The social marks match CodigoAi's design-system icon set.
const socialIcons = {
  github: "M21.5 12A9.5 9.5 0 0 1 12 21.5A9.5 9.5 0 0 1 2.5 12A9.5 9.5 0 0 1 12 2.5A9.5 9.5 0 0 1 21.5 12ZM20 12A8 8 0 0 0 12 4A8 8 0 0 0 4 12A8 8 0 0 0 12 20A8 8 0 0 0 20 12ZM7.7 9.1L8.25 9.6L7.51 9.71L7.01 6.21A0.75 0.75 0 0 1 7.33 5.48A0.75 0.75 0 0 1 8.13 5.45L10.88 7.05L10.5 7.7L10.32 6.97L10.52 6.92L10.73 6.88L10.94 6.84L11.15 6.81L11.36 6.78L11.58 6.76L11.79 6.75L12 6.75L12.21 6.75L12.42 6.76L12.64 6.78L12.85 6.81L13.06 6.84L13.27 6.88L13.48 6.92L13.68 6.97L13.5 7.7L13.12 7.05L15.87 5.45A0.75 0.75 0 0 1 16.67 5.48A0.75 0.75 0 0 1 16.99 6.21L16.49 9.71L15.75 9.6L16.3 9.1L16.48 9.29L16.66 9.51L16.82 9.74L16.97 9.97L17.1 10.22L17.22 10.47L17.31 10.73L17.4 11L17.46 11.27L17.52 11.55L17.55 11.83L17.57 12.12L17.57 12.41L17.56 12.71L17.53 13.01L17.49 13.33L17.41 13.69L17.31 14.03L17.19 14.36L17.05 14.67L16.88 14.97L16.68 15.25L16.47 15.52L16.23 15.76L15.97 15.98L15.69 16.19L15.39 16.37L15.07 16.53L14.74 16.67L14.39 16.8L14.03 16.9L13.58 17L10.42 17L9.97 16.9L9.61 16.8L9.26 16.67L8.93 16.53L8.61 16.37L8.31 16.19L8.03 15.98L7.77 15.76L7.53 15.52L7.32 15.25L7.12 14.97L6.95 14.67L6.81 14.36L6.69 14.03L6.59 13.69L6.51 13.33L6.47 13.01L6.44 12.71L6.43 12.41L6.43 12.12L6.45 11.83L6.48 11.55L6.54 11.27L6.6 11L6.69 10.73L6.78 10.47L6.9 10.22L7.03 9.97L7.18 9.74L7.34 9.51L7.52 9.29ZM8.66 10.27L8.54 10.42L8.43 10.57L8.33 10.73L8.24 10.89L8.17 11.05L8.1 11.22L8.05 11.4L8 11.58L7.97 11.77L7.94 11.97L7.93 12.18L7.93 12.39L7.94 12.61L7.96 12.84L7.99 13.07L8.04 13.32L8.11 13.56L8.19 13.78L8.29 13.98L8.4 14.17L8.52 14.35L8.65 14.51L8.8 14.67L8.97 14.81L9.15 14.94L9.35 15.06L9.57 15.17L9.8 15.28L10.06 15.37L10.34 15.45L10.58 15.5L13.42 15.5L13.66 15.45L13.94 15.37L14.2 15.28L14.43 15.17L14.65 15.06L14.85 14.94L15.03 14.81L15.2 14.67L15.35 14.51L15.48 14.35L15.6 14.17L15.71 13.98L15.81 13.78L15.89 13.56L15.96 13.32L16.01 13.07L16.04 12.84L16.06 12.61L16.07 12.39L16.07 12.18L16.06 11.97L16.03 11.77L16 11.58L15.95 11.4L15.9 11.22L15.83 11.05L15.76 10.89L15.67 10.73L15.57 10.57L15.46 10.42L15.34 10.27L15.2 10.1A0.75 0.75 0 0 1 15.01 9.49L15.51 5.99L16.25 6.1L16.63 6.75L13.88 8.35A0.75 0.75 0 0 1 13.32 8.43L13.14 8.38L12.98 8.35L12.81 8.32L12.65 8.29L12.49 8.27L12.33 8.26L12.16 8.25L12 8.25L11.84 8.25L11.67 8.26L11.51 8.27L11.35 8.29L11.19 8.32L11.02 8.35L10.86 8.38L10.68 8.43A0.75 0.75 0 0 1 10.12 8.35L7.37 6.75L7.75 6.1L8.49 5.99L8.99 9.49A0.75 0.75 0 0 1 8.8 10.1ZM9.75 16.25A0.75 0.75 0 0 1 10.5 15.5A0.75 0.75 0 0 1 11.25 16.25L11.25 20.5L11.25 20.5A0.75 0.75 0 0 1 10.5 21.25A0.75 0.75 0 0 1 9.75 20.5L9.75 16.25ZM12.75 16.25A0.75 0.75 0 0 1 13.5 15.5A0.75 0.75 0 0 1 14.25 16.25L14.25 20.5L14.25 20.5A0.75 0.75 0 0 1 13.5 21.25A0.75 0.75 0 0 1 12.75 20.5L12.75 16.25ZM10.52 18A0.75 0.75 0 0 1 11.25 18.77A0.75 0.75 0 0 1 10.48 19.5L10.19 19.49L9.88 19.47L9.58 19.43L9.29 19.37L9 19.3L8.73 19.21L8.46 19.1L8.21 18.97L7.96 18.83L7.73 18.67L7.51 18.49L7.3 18.3L7.1 18.09L6.92 17.86L6.75 17.62L6.61 17.39L6.61 17.39A0.75 0.75 0 0 1 6.86 16.36A0.75 0.75 0 0 1 7.89 16.61L8.01 16.8L8.12 16.96L8.24 17.1L8.36 17.23L8.49 17.36L8.62 17.46L8.77 17.56L8.92 17.65L9.08 17.73L9.25 17.8L9.43 17.86L9.62 17.91L9.82 17.95L10.04 17.98L10.26 17.99L10.52 18Z",
  linkedin: "M6.25 2.5L17.75 2.5A3.75 3.75 0 0 1 21.5 6.25L21.5 17.75A3.75 3.75 0 0 1 17.75 21.5L6.25 21.5A3.75 3.75 0 0 1 2.5 17.75L2.5 6.25A3.75 3.75 0 0 1 6.25 2.5ZM6.25 4A2.25 2.25 0 0 0 4 6.25L4 17.75A2.25 2.25 0 0 0 6.25 20L17.75 20A2.25 2.25 0 0 0 20 17.75L20 6.25A2.25 2.25 0 0 0 17.75 4L6.25 4ZM9.2 7.9A1.2 1.2 0 0 1 8 9.1A1.2 1.2 0 0 1 6.8 7.9A1.2 1.2 0 0 1 8 6.7A1.2 1.2 0 0 1 9.2 7.9ZM7.25 10.75A0.75 0.75 0 0 1 8 10A0.75 0.75 0 0 1 8.75 10.75L8.75 16.75L8.75 16.75A0.75 0.75 0 0 1 8 17.5A0.75 0.75 0 0 1 7.25 16.75L7.25 10.75ZM12.75 16.75A0.75 0.75 0 0 1 12 17.5A0.75 0.75 0 0 1 11.25 16.75L11.25 10.75L11.25 10.75A0.75 0.75 0 0 1 12 10A0.75 0.75 0 0 1 12.75 10.75L12.75 16.75ZM12.75 13.78A0.75 0.75 0 0 1 11.97 14.5A0.75 0.75 0 0 1 11.25 13.72L11.26 13.47L11.3 13.19L11.36 12.91L11.45 12.64L11.55 12.38L11.68 12.12L11.84 11.89L12.01 11.66L12.2 11.45L12.41 11.26L12.64 11.09L12.87 10.93L13.13 10.8L13.39 10.7L13.66 10.61L13.94 10.55L14.22 10.51L14.5 10.5L14.78 10.51L15.06 10.55L15.34 10.61L15.61 10.7L15.87 10.8L16.13 10.93L16.36 11.09L16.59 11.26L16.8 11.45L16.99 11.66L17.16 11.89L17.32 12.12L17.45 12.38L17.55 12.64L17.64 12.91L17.7 13.19L17.74 13.47L17.75 13.73L17.75 16.75L17.75 16.75A0.75 0.75 0 0 1 17 17.5A0.75 0.75 0 0 1 16.25 16.75L16.25 13.77L16.24 13.6L16.22 13.45L16.19 13.3L16.14 13.15L16.09 13.01L16.01 12.88L15.93 12.75L15.84 12.63L15.74 12.51L15.62 12.41L15.5 12.32L15.37 12.24L15.24 12.16L15.1 12.11L14.95 12.06L14.8 12.03L14.65 12.01L14.5 12L14.35 12.01L14.2 12.03L14.05 12.06L13.9 12.11L13.76 12.16L13.63 12.24L13.5 12.32L13.38 12.41L13.26 12.51L13.16 12.63L13.07 12.75L12.99 12.88L12.91 13.01L12.86 13.15L12.81 13.3L12.78 13.45L12.76 13.6L12.75 13.78Z",
};

type FooterLink = {
  label: string;
  href: string;
  icon?: keyof typeof socialIcons;
};

type Props = {
  name: string;
  year: ReactNode;
  projectId: string;
  notesPath: string;
  about: FooterLink;
  privacyHref: string;
  projectLinks: FooterLink[];
  sourceHref?: string;
};

const codigoAi = 'https://codigoai.dev';
const portfolioLinks: FooterLink[] = [
  { label: 'Aileen Suarez', href: 'https://aileensuarez.dev/' },
  { label: 'CodigoAi', href: codigoAi + '/' },
  { label: 'All projects', href: codigoAi + '/projects' },
];
const profileLinks: FooterLink[] = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aileensuarez/', icon: 'linkedin' },
  { label: 'Aileen’s GitHub', href: 'https://github.com/aileensuarez', icon: 'github' },
  { label: 'CodigoAi GitHub', href: 'https://github.com/codigoai-dev', icon: 'github' },
];

function FooterGroup({ label, links }: { label: string; links: FooterLink[] }) {
  return (
    <div className="project-footer-group">
      <h2>{label}</h2>
      <ul>
        {links.map(({ href, label: text, icon }) => (
          <li key={href}>
            <a href={href}>
              {icon && <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d={socialIcons[icon]} /></svg>}
              <span>{text}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ProjectFooter({ name, year, projectId, notesPath, about, privacyHref, projectLinks, sourceHref }: Props) {
  const links: FooterLink[] = [
    ...projectLinks,
    about,
    { label: 'Privacy', href: privacyHref },
    { label: 'Engineering notes', href: codigoAi + notesPath },
    { label: 'Contact engineer', href: codigoAi + '/contact?project=' + projectId },
  ];
  if (sourceHref) links.push({ label: 'Project source', href: sourceHref });

  return (
    <div className="project-footer-layout">
      <div className="project-footer-identity">
        <p className="project-footer-name">{name}</p>
        <p className="project-footer-copyright">© {year} {name}</p>
      </div>
      <nav className="project-footer-nav" aria-label="Footer">
        <FooterGroup label="Project" links={links} />
        <FooterGroup label="Portfolio" links={portfolioLinks} />
        <FooterGroup label="Profiles" links={profileLinks} />
      </nav>
    </div>
  );
}
