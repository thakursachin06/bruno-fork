/**
 * Comparing two load-test runs: the current run or reports exported as JSON
 * (Export → JSON). Plain functions, so the UI only lays out what they return.
 */
import { describeProfile } from '../exporters';
import { machineOf, targetOf } from '../runPlace';

// Reads an exported JSON report; throws a readable error for anything else.
export const parseRunFile = (text) => {
  let report;
  try {
    report = JSON.parse(text);
  } catch (error) {
    throw new Error('This file isn\'t valid JSON. Export the run with Export → JSON.');
  }
  if (!report || typeof report !== 'object' || !report.totals?.latency || !Array.isArray(report.byRequest) || !Array.isArray(report.timeline)) {
    throw new Error('This isn\'t a Bruno load-test export. Export a finished run with Export → JSON.');
  }
  return report;
};

const formatDate = (ms) => (ms ? new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '–');
const seconds = (value) => (value === null || value === undefined ? '–' : value < 60 ? `${Math.round(value)} s` : `${Math.floor(value / 60)} min ${Math.round(value % 60)} s`);

// Setting rows: [label, value for A, value for B, differs]. Missing values (older exports) show as "–".
export const settingsRows = (a, b) => {
  const pick = (report, read) => {
    if (!report) return '–';
    const value = read(report);
    return value === null || value === undefined || value === '' ? '–' : String(value);
  };
  const rows = [
    ['Collection', (r) => r.collection],
    ['Started', (r) => formatDate(r.startedAt)],
    ['Ran on', (r) => (r.runEnvironment ? [r.runEnvironment.where?.label, r.runEnvironment.where?.runner].filter(Boolean).join(' · ') : null)],
    ['Machine', (r) => machineOf(r.runEnvironment)],
    ['Commit', (r) => (r.runEnvironment?.where?.commit ? [r.runEnvironment.where.branch, r.runEnvironment.where.commit].filter(Boolean).join(' @ ') : null)],
    ['Bruno version', (r) => r.runEnvironment?.runtime?.bruno],
    ['Target', (r) => targetOf(r.runEnvironment)],
    ['Load profile', (r) => (r.profile ? describeProfile(r.profile) : null)],
    ['Duration', (r) => seconds(r.durationSec)],
    ['Peak virtual users', (r) => r.virtualUsers?.peakActive],
    ['Scripts and tests', (r) => (r.mode ? (r.mode === 'quick' ? 'Off' : 'On') : null)],
    ['Pause between runs', (r) => (r.settings ? `${r.settings.thinkTimeMs} ms` : null)],
    ['Reuse script sandboxes', (r) => (r.settings ? (r.settings.sharedSandbox ? 'On' : 'Off') : null)],
    ['Workers', (r) => r.workers?.count],
    ['Iteration data', (r) => (r.data ? `${r.data.name} (${r.data.rows} rows, ${r.data.mode})` : 'None')],
    ['Groups', (r) => (r.groups?.length ? r.groups.map((group) => `${group.name} ${group.share}%`).join(', ') : 'None')]
  ];
  return rows.map(([label, read]) => {
    const valueA = pick(a, read);
    const valueB = pick(b, read);
    // When they started always differs; it isn't a difference in setup.
    return { label, a: valueA, b: valueB, differs: !['Started', 'Commit'].includes(label) && valueA !== valueB };
  });
};

// Settings whose difference makes the numbers hard to compare.
const KEY_SETTINGS = ['Ran on', 'Machine', 'Target', 'Load profile', 'Scripts and tests', 'Pause between runs', 'Reuse script sandboxes', 'Workers', 'Groups'];
export const keyDifferences = (rows) => rows.filter((row) => row.differs && KEY_SETTINGS.includes(row.label)).map((row) => row.label);

const NEUTRAL_BAND = 0.02;

/**
 * Change from A to B. `better` says which direction is good ('lower' for times and
 * errors, 'higher' for throughput). Tone: 'better' | 'worse' | 'same' | 'none'.
 */
export const change = (a, b, { better = 'lower', unit = '', percentPoints = false } = {}) => {
  if (a === null || a === undefined || b === null || b === undefined) return { text: '–', tone: 'none' };
  const diff = b - a;
  if (percentPoints) {
    const points = diff * 100;
    if (Math.abs(points) < 0.05) return { text: 'same', tone: 'same' };
    const good = better === 'lower' ? points < 0 : points > 0;
    return { text: `${points > 0 ? '+' : '−'}${Math.abs(points).toFixed(2)} pts`, tone: good ? 'better' : 'worse' };
  }
  if (a === 0 && b === 0) return { text: 'same', tone: 'same' };
  const relative = a === 0 ? Infinity : diff / Math.abs(a);
  if (Math.abs(relative) < NEUTRAL_BAND) return { text: 'same', tone: 'same' };
  const good = better === 'lower' ? diff < 0 : diff > 0;
  const amount = Math.abs(diff) >= 100 ? Math.round(Math.abs(diff)).toLocaleString() : (Math.round(Math.abs(diff) * 10) / 10).toString();
  const share = Number.isFinite(relative) ? ` (${relative > 0 ? '+' : '−'}${Math.round(Math.abs(relative) * 100)}%)` : '';
  return { text: `${diff > 0 ? '+' : '−'}${amount}${unit}${share}`, tone: good ? 'better' : 'worse' };
};

export const SUMMARY_METRICS = [
  { key: 'count', label: 'Requests sent', read: (r) => r.totals?.count, better: 'higher', format: (v) => Math.round(v).toLocaleString() },
  { key: 'rps', label: 'Requests/s', read: (r) => r.totals?.rps, better: 'higher', format: (v) => v.toFixed(1) },
  { key: 'mean', label: 'Avg. response', read: (r) => r.totals?.latency?.mean, unit: ' ms', format: (v) => `${Math.round(v).toLocaleString()} ms` },
  { key: 'p90', label: 'P90', read: (r) => r.totals?.latency?.p90, unit: ' ms', format: (v) => `${Math.round(v).toLocaleString()} ms` },
  { key: 'p95', label: 'P95', read: (r) => r.totals?.latency?.p95, unit: ' ms', format: (v) => `${Math.round(v).toLocaleString()} ms` },
  { key: 'p99', label: 'P99', read: (r) => r.totals?.latency?.p99, unit: ' ms', format: (v) => `${Math.round(v).toLocaleString()} ms` },
  { key: 'errorRate', label: 'Error %', read: (r) => r.totals?.errorRate, percentPoints: true, format: (v) => `${(v * 100).toFixed(2)}%` },
  { key: 'failureRate', label: 'Failure %', read: (r) => r.totals?.failureRate, percentPoints: true, format: (v) => `${(v * 100).toFixed(2)}%` },
  { key: 'cpu', label: 'Peak CPU', read: (r) => r.machine?.peakCpuPercent, unit: ' pts', format: (v) => `${v.toFixed(1)}%` }
];

export const summaryRows = (a, b) => SUMMARY_METRICS.map((metric) => {
  const valueA = a ? metric.read(a) : null;
  const valueB = b ? metric.read(b) : null;
  const show = (value) => (value === null || value === undefined ? '–' : metric.format(value));
  return {
    key: metric.key,
    label: metric.label,
    a: show(valueA),
    b: show(valueB),
    change: change(valueA, valueB, { better: metric.better || 'lower', unit: metric.unit || '', percentPoints: metric.percentPoints })
  };
});

// Requests in both runs, matched by name (B's order first, then any only in A).
export const requestRows = (a, b) => {
  const rowsA = new Map((a?.byRequest || []).map((row) => [row.name, row]));
  const rowsB = new Map((b?.byRequest || []).map((row) => [row.name, row]));
  const names = [...rowsB.keys(), ...[...rowsA.keys()].filter((name) => !rowsB.has(name))];
  return names.map((name) => {
    const rowA = rowsA.get(name);
    const rowB = rowsB.get(name);
    return {
      name,
      method: rowB?.method || rowA?.method || '',
      only: rowA && rowB ? null : rowA ? 'a' : 'b',
      countA: rowA?.count ?? null,
      countB: rowB?.count ?? null,
      p95A: rowA?.latency?.p95 ?? null,
      p95B: rowB?.latency?.p95 ?? null,
      p95Change: change(rowA?.latency?.p95, rowB?.latency?.p95, { unit: ' ms' }),
      errorA: rowA?.errorRate ?? null,
      errorB: rowB?.errorRate ?? null,
      errorChange: change(rowA?.errorRate, rowB?.errorRate, { percentPoints: true })
    };
  });
};

// Both timelines on one axis: seconds since each run started.
export const alignTimelines = (a, b) => {
  const length = Math.max(a?.timeline?.length || 0, b?.timeline?.length || 0);
  const at = (report, index, read) => {
    const point = report?.timeline?.[index];
    return point ? read(point) : null;
  };
  const series = (report, read) => Array.from({ length }, (_, index) => at(report, index, read));
  const rps = (point) => point.rps ?? 0;
  const p95 = (point) => point.latency?.p95 ?? point.p95 ?? null;
  const errors = (point) => (point.rps ? (point.errorRate || 0) * 100 : 0);
  return {
    seconds: Array.from({ length }, (_, index) => index),
    rpsA: series(a, rps),
    rpsB: series(b, rps),
    p95A: series(a, p95),
    p95B: series(b, p95),
    errorsA: series(a, errors),
    errorsB: series(b, errors)
  };
};
