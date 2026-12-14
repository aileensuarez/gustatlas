import { appPath } from '../../paths';

export const metadata = {
  title: 'How GustAtlas compares weather forecast models',
  description: 'See which forecast models GustAtlas compares, how often it updates and how the public demo handles city searches and location.',
};

export default function AboutPage() {
  return (
    <>
      <header className="page-head">
        <div className="page-head-main">
          <h1>How GustAtlas compares weather forecast models</h1>
          <p className="lead">GustAtlas is a CodigoAi project by Aileen Suarez. It shows where weather models agree and where the forecast is less certain.</p>
        </div>
      </header>
      <section className="panel" aria-labelledby="sources-title">
        <h2 id="sources-title">Forecast sources and updates</h2>
        <p><a href="https://open-meteo.com/">Open-Meteo</a> provides forecasts from ECMWF IFS, NOAA GFS, DWD ICON and Environment Canada GEM. GustAtlas normally checks for new data hourly for the locations it maintains. Models publish on different schedules. Check the update times and look at the spread between models when planning an outdoor activity.</p>
      </section>
      <section className="panel" aria-labelledby="freshness-title">
        <h2 id="freshness-title">Forecast spread and freshness</h2>
        <p>GustAtlas reports the median and the lowest-to-highest range for the models that supplied a value at each hour. Spread describes disagreement between these forecasts. It is not a probability or a measurement of forecast accuracy. A comparison needs at least two model values for each core weather measure. Precipitation totals and peak gusts are aligned to the start of the hour they cover.</p>
        <p>GustAtlas records when it fetches usable data. Forecast drift uses those saved snapshots to compare predictions for the same hour. The timestamps are fetch times, because the <a href="https://open-meteo.com/en/docs">Open-Meteo Forecast API</a> combines recent model runs into a continuous forecast. Individual model initialization times require <a href="https://open-meteo.com/en/docs/single-runs-api">run-specific data</a>.</p>
      </section>
      <section className="panel" aria-labelledby="windows-title">
        <h2 id="windows-title">Outdoor weather windows</h2>
        <p>The <a href={appPath('/windows')}>outdoor weather planner</a> skips locations with no successful fetch in the last three hours. An hour needs at least two model values for the weather measures used in the score and must meet your configured limits.</p>
        <p><a href={appPath('/locations')}>Browse the tracked locations</a> or open a city forecast to compare the models.</p>
      </section>
      <section className="panel" id="privacy" aria-labelledby="privacy-title">
        <h2 id="privacy-title">Privacy</h2>
        <p>The public demo keeps the locations and activity preferences you add, your active selection, and saved weather windows in this browser tab’s session storage. The database holds the maintained locations and their forecast history. Your demo locations are kept out of that database.</p>
        <p>City searches go through GustAtlas to Open-Meteo’s geocoding service. If you choose to use your current location and grant browser permission, the browser rounds the coordinates to two decimal places before sending them. Selected city coordinates or rounded device coordinates go to Open-Meteo to look up forecasts. GustAtlas keeps search and forecast responses in a temporary in-memory cache and reuses them for up to 15 minutes.</p>
        <p>GustAtlas uses request IP addresses in memory to limit repeated requests. Hosting and network providers also process requests to deliver and protect the service.</p>
        <p>Aileen Suarez operates GustAtlas. For privacy questions or requests, email <a href="mailto:hello@codigoai.dev">hello@codigoai.dev</a>. When you use the project contact form, the <a href="https://codigoai.dev/privacy#enquiries">CodigoAi enquiry notice</a> applies.</p>
      </section>
    </>
  );
}
