import React from 'react';
import { IconInfoCircle } from '@tabler/icons';

/**
 * Where each request's time goes, on average: waiting for a connection, DNS,
 * TCP connect, TLS, sending, waiting for the server (time to first byte) and
 * receiving the body. One bar for all requests, then one per request on a shared
 * scale, so slow requests are long and the cause is the widest segment.
 */

export const PHASES = [
  { key: 'blocked', label: 'Queued', info: 'Waiting for a free connection to the server.' },
  { key: 'dns', label: 'DNS', info: 'Looking up the host name (new connections only).' },
  { key: 'connect', label: 'Connect', info: 'Opening the TCP connection (new connections only).' },
  { key: 'tls', label: 'TLS', info: 'The TLS handshake (new HTTPS connections only).' },
  { key: 'sending', label: 'Sending', info: 'Writing the request.' },
  { key: 'waiting', label: 'Waiting', info: 'From the request sent to the first byte back: the server\'s processing time plus network latency.' },
  { key: 'receiving', label: 'Receiving', info: 'Downloading the response body.' }
];

export const formatPhaseMs = (value) => {
  if (value === null || value === undefined) return '–';
  if (value === 0) return '0 ms';
  if (value < 1) return `${value.toFixed(2)} ms`;
  if (value < 10) return `${value.toFixed(1)} ms`;
  return `${Math.round(value).toLocaleString()} ms`;
};

const totalOf = (phases) => PHASES.reduce((sum, phase) => sum + (phases?.[phase.key] || 0), 0);

const PhaseBar = ({ phases, scale, testId }) => {
  const total = totalOf(phases);
  return (
    <div className="phase-track" data-testid={testId}>
      <div className="phase-bar" style={{ width: `${scale > 0 ? (total / scale) * 100 : 0}%` }}>
        {PHASES.map((phase) => {
          const value = phases?.[phase.key] || 0;
          if (!value || !total) return null;
          return (
            <span
              key={phase.key}
              className={`phase-segment phase-${phase.key}`}
              style={{ width: `${(value / total) * 100}%` }}
              title={`${phase.label}: ${formatPhaseMs(value)} (${Math.round((value / total) * 100)}%)`}
            />
          );
        })}
      </div>
    </div>
  );
};

const TimingBreakdown = ({ totals, rows = [] }) => {
  const overall = totals?.phases;
  if (!overall) return null;
  const timedRows = rows.filter((row) => row.phases);
  const scale = Math.max(totalOf(overall), ...timedRows.map((row) => totalOf(row.phases)));

  return (
    <div className="timing-breakdown flex flex-col gap-2" data-testid="load-test-timings">
      <div className="flex items-center gap-1">
        <span className="font-medium">Where the time goes</span>
        <span className="summary-info" title="Average per request that got a response. DNS, Connect and TLS only happen when a new connection is opened; reused connections skip them." aria-label="About these timings">
          <IconInfoCircle size={13} strokeWidth={1.5} />
        </span>
      </div>

      <div className="phase-legend flex flex-wrap gap-x-4 gap-y-1">
        {PHASES.map((phase) => (
          <span key={phase.key} className="phase-legend-item" title={phase.info} data-testid={`load-test-phase-${phase.key}`}>
            <span className={`phase-swatch phase-${phase.key}`} />
            {phase.label} <span className="phase-legend-value">{formatPhaseMs(overall[phase.key])}</span>
          </span>
        ))}
      </div>

      <div className="phase-rows">
        <div className="phase-row phase-row-total">
          <span className="phase-name">All requests</span>
          <PhaseBar phases={overall} scale={scale} testId="load-test-timings-all" />
          <span className="phase-total">{formatPhaseMs(totalOf(overall))}</span>
        </div>
        {timedRows.map((row) => (
          <div key={row.name} className="phase-row" data-testid="load-test-timings-row">
            <span className="phase-name" title={row.name}>{row.name}</span>
            <PhaseBar phases={row.phases} scale={scale} />
            <span className="phase-total">{formatPhaseMs(totalOf(row.phases))}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TimingBreakdown;
