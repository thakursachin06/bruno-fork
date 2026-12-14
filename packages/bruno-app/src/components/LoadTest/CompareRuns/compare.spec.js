import { alignTimelines, change, keyDifferences, parseRunFile, requestRows, settingsRows, summaryRows } from './compare';

const run = (overrides = {}) => ({
  collection: 'Shop',
  mode: 'scenario',
  profile: { type: 'fixed', vus: 20, durationSec: 60 },
  settings: { thinkTimeMs: 0, sharedSandbox: false, maxWorkers: 'auto' },
  startedAt: Date.UTC(2026, 11, 14, 10, 0, 0),
  durationSec: 60,
  workers: { count: 4 },
  virtualUsers: { peakActive: 20 },
  machine: { peakCpuPercent: 40 },
  totals: { count: 6000, rps: 100, errorRate: 0.01, failureRate: 0, latency: { mean: 40, p90: 80, p95: 100, p99: 150 } },
  byRequest: [
    { name: 'Login', method: 'POST', count: 3000, errorRate: 0, latency: { p95: 50 } },
    { name: 'Pay', method: 'POST', count: 3000, errorRate: 0.02, latency: { p95: 200 } }
  ],
  timeline: [{ second: 0, rps: 90, errorRate: 0, latency: { p95: 90 } }, { second: 1, rps: 110, errorRate: 0.1, latency: { p95: 110 } }],
  ...overrides
});

describe('comparing runs', () => {
  it('reads an exported report and rejects anything else', () => {
    expect(parseRunFile(JSON.stringify(run())).totals.count).toBe(6000);
    expect(() => parseRunFile('not json')).toThrow('valid JSON');
    expect(() => parseRunFile(JSON.stringify({ hello: 'world' }))).toThrow('Bruno load-test export');
  });

  it('describes a change as better, worse or the same, by direction', () => {
    expect(change(100, 80, { unit: ' ms' })).toEqual({ text: '−20 ms (−20%)', tone: 'better' });
    expect(change(100, 130, { unit: ' ms' })).toEqual({ text: '+30 ms (+30%)', tone: 'worse' });
    expect(change(100, 101)).toEqual({ text: 'same', tone: 'same' });
    expect(change(100, 150, { better: 'higher' }).tone).toBe('better');
    expect(change(0.01, 0.035, { percentPoints: true })).toEqual({ text: '+2.50 pts', tone: 'worse' });
    expect(change(null, 5)).toEqual({ text: '–', tone: 'none' });
  });

  it('summarises the headline numbers of both runs', () => {
    const rows = summaryRows(run(), run({ totals: { ...run().totals, rps: 120, latency: { ...run().totals.latency, p95: 90 } } }));
    expect(rows.find((row) => row.key === 'rps')).toMatchObject({ a: '100.0', b: '120.0', change: { tone: 'better' } });
    expect(rows.find((row) => row.key === 'p95')).toMatchObject({ a: '100 ms', b: '90 ms', change: { text: '−10 ms (−10%)', tone: 'better' } });
    expect(rows.find((row) => row.key === 'errorRate').change.tone).toBe('same');
  });

  it('matches requests by name and marks ones in only one run', () => {
    const rows = requestRows(run(), run({ byRequest: [{ name: 'Pay', method: 'POST', count: 10, errorRate: 0, latency: { p95: 100 } }, { name: 'Search', method: 'GET', count: 5, errorRate: 0, latency: { p95: 20 } }] }));
    expect(rows.map((row) => [row.name, row.only])).toEqual([['Pay', null], ['Search', 'b'], ['Login', 'a']]);
    expect(rows[0].p95Change.tone).toBe('better');
  });

  it('flags setup differences that make the numbers hard to compare', () => {
    const rows = settingsRows(run(), run({ startedAt: Date.UTC(2026, 11, 15), settings: { thinkTimeMs: 1000, sharedSandbox: true }, workers: { count: 2 } }));
    expect(rows.find((row) => row.label === 'Started').differs).toBe(false);
    expect(keyDifferences(rows)).toEqual(['Pause between runs', 'Reuse script sandboxes', 'Workers']);
    // Older exports without settings still compare.
    expect(settingsRows(run({ settings: undefined }), run()).find((row) => row.label === 'Pause between runs').a).toBe('–');
  });

  it('lines both timelines up by elapsed seconds', () => {
    const aligned = alignTimelines(run(), run({ timeline: [run().timeline[0]] }));
    expect(aligned.seconds).toEqual([0, 1]);
    expect(aligned.rpsA).toEqual([90, 110]);
    expect(aligned.rpsB).toEqual([90, null]);
    expect(aligned.errorsA).toEqual([0, 10]);
  });

  it('flags runs from different places or machines, but not different commits', () => {
    const where = (kind, label, commit) => ({ where: { kind, label, branch: 'main', commit }, machine: { os: 'Linux 6.5', cpu: 'AMD EPYC', cores: 4, memoryGb: 16 }, runtime: { bruno: '2.0.0' }, target: { environment: 'Staging', hosts: ['api.example.com'] } });
    const nightly = (commit) => ({ startedAt: 1, runEnvironment: where('ci', 'GitHub Actions', commit) });
    const sameRunner = settingsRows(nightly('aaa1111'), nightly('bbb2222'));
    expect(sameRunner.find((row) => row.label === 'Commit')).toEqual(expect.objectContaining({ a: 'main @ aaa1111', b: 'main @ bbb2222', differs: false }));
    expect(keyDifferences(sameRunner)).toEqual([]);
    const laptop = { startedAt: 1, runEnvironment: { ...where('local', 'This computer', null), machine: { os: 'macOS 15.1', cpu: 'Apple M2 Pro', cores: 10, memoryGb: 16 } } };
    expect(keyDifferences(settingsRows(nightly('aaa1111'), laptop))).toEqual(['Ran on', 'Machine']);
  });
});
