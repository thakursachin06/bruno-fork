import React, { useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { IconArrowsLeftRight, IconFileUpload, IconUpload, IconX } from '@tabler/icons';
import Button from 'ui/Button/index';
import { setCompareRun, swapCompareRuns } from 'providers/ReduxStore/slices/load-tests';
import TimeSeriesChart from '../TimeSeriesChart';
import { alignTimelines, keyDifferences, parseRunFile, requestRows, settingsRows, summaryRows } from './compare';

/**
 * Compare two runs side by side: A (baseline) and B, each the current run or a
 * report exported with Export → JSON. Shows whether the setups match, the
 * headline numbers with their change, both runs over elapsed time, and each request.
 */

const SLOTS = [
  { key: 'a', title: 'A · Baseline', empty: 'The run to compare against' },
  { key: 'b', title: 'B · Compare', empty: 'The run to check' }
];

const formatMs = (value) => (value === null || value === undefined ? '–' : `${Math.round(value).toLocaleString()} ms`);
const formatPercent = (value) => (value === null || value === undefined ? '–' : `${(value * 100).toFixed(2)}%`);
const formatCount = (value) => (value === null || value === undefined ? '–' : value.toLocaleString());
const startedLabel = (report) => (report?.startedAt ? new Date(report.startedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Unknown start');

const readText = (file) => (typeof file.text === 'function'
  ? file.text()
  : new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  }));

const Change = ({ value, testId }) => <span className={`change change-${value.tone}`} data-testid={testId}>{value.text}</span>;

// One side of the comparison: a drop zone for an exported report until a run is chosen.
const RunSlot = ({ slot, run, currentRun, onUpload, onUseCurrent, onClear }) => {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const usingCurrent = run?.source === 'run' && currentRun && run.report.startedAt === currentRun.report.startedAt;
  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) onUpload(file);
  };
  const dropProps = {
    onDragOver: (event) => {
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (event) => {
      event.preventDefault();
      setDragging(false);
      const file = event.dataTransfer?.files?.[0];
      if (file) onUpload(file);
    }
  };
  const actions = (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" color="secondary" icon={<IconUpload size={14} />} onClick={() => inputRef.current?.click()} data-testid={`load-test-compare-upload-${slot.key}`}>
        {run ? 'Replace…' : 'Upload JSON…'}
      </Button>
      {currentRun && !usingCurrent && (
        <Button size="sm" variant="outline" color="secondary" onClick={onUseCurrent} data-testid={`load-test-compare-current-${slot.key}`}>
          Use {currentRun.label}
        </Button>
      )}
    </div>
  );

  return (
    <div className={`compare-slot ${run ? 'is-filled' : 'is-empty'} ${dragging ? 'is-dragging' : ''}`} {...dropProps} data-testid={`load-test-compare-slot-${slot.key}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="compare-slot-title">{slot.title}</span>
        {run && (
          <button type="button" className="compare-clear" onClick={onClear} title="Remove this run" aria-label={`Remove run ${slot.key.toUpperCase()}`} data-testid={`load-test-compare-clear-${slot.key}`}>
            <IconX size={14} strokeWidth={1.5} />
          </button>
        )}
      </div>
      {run ? (
        <>
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-medium truncate" title={run.label} data-testid={`load-test-compare-label-${slot.key}`}>{run.label}</span>
            <span className="text-xs text-muted truncate">
              {run.source === 'file' ? run.fileName : 'From this session'} · {startedLabel(run.report)}
            </span>
          </div>
          <div className="compare-slot-stats">
            <span><strong>{formatCount(run.report.totals?.count)}</strong> requests</span>
            <span><strong>{(run.report.totals?.rps ?? 0).toFixed(1)}</strong> req/s</span>
            <span>P95 <strong>{formatMs(run.report.totals?.latency?.p95)}</strong></span>
          </div>
          {actions}
        </>
      ) : (
        <div className="compare-drop">
          <IconFileUpload size={22} strokeWidth={1.5} aria-hidden="true" />
          <span className="text-sm">{slot.empty}</span>
          <span className="text-xs text-muted">Drop a report exported with Export → JSON here{currentRun ? ', or use a run from this session' : ''}.</span>
          {actions}
        </div>
      )}
      <input ref={inputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleFile} data-testid={`load-test-compare-file-${slot.key}`} />
    </div>
  );
};

const CompareRuns = ({ collectionUid, compare, currentRun }) => {
  const dispatch = useDispatch();
  const a = compare?.a || null;
  const b = compare?.b || null;
  const setRun = (slot, run) => dispatch(setCompareRun({ collectionUid, slot, run }));

  const upload = async (slot, file) => {
    try {
      const report = parseRunFile(await readText(file));
      const name = file.name.replace(/\.json$/i, '');
      setRun(slot, { label: report.runName || name, source: 'file', fileName: file.name, report });
    } catch (error) {
      toast.error(error.message);
    }
  };

  const both = Boolean(a && b);
  const settings = both ? settingsRows(a.report, b.report) : [];
  const differences = keyDifferences(settings);
  const timelines = both ? alignTimelines(a.report, b.report) : null;
  const chartSeries = both
    ? [
        { key: 'rpsB', label: 'Requests/s · B', values: timelines.rpsB, scale: 'rps', color: '#2f9e8f', fill: true, format: (v) => `${v.toFixed(1)}/s` },
        { key: 'rpsA', label: 'Requests/s · A', values: timelines.rpsA, scale: 'rps', color: '#2f9e8f', dash: [5, 4], format: (v) => `${v.toFixed(1)}/s` },
        { key: 'p95B', label: 'P95 · B', values: timelines.p95B, scale: 'ms', color: '#3b6fd6', width: 2, format: formatMs },
        { key: 'p95A', label: 'P95 · A', values: timelines.p95A, scale: 'ms', color: '#3b6fd6', dash: [5, 4], format: formatMs },
        { key: 'errorsB', label: 'Error % · B', values: timelines.errorsB, scale: 'percent', range: [0, 100], color: '#d9534f', show: false, format: (v) => `${v.toFixed(2)}%` },
        { key: 'errorsA', label: 'Error % · A', values: timelines.errorsA, scale: 'percent', color: '#d9534f', dash: [5, 4], show: false, format: (v) => `${v.toFixed(2)}%` }
      ]
    : [];

  return (
    <div className="compare-runs flex flex-col gap-5" data-testid="load-test-compare">
      <div className="compare-slots">
        <RunSlot slot={SLOTS[0]} run={a} currentRun={currentRun} onUpload={(file) => upload('a', file)} onUseCurrent={() => setRun('a', currentRun)} onClear={() => setRun('a', null)} />
        <button type="button" className="compare-swap" onClick={() => dispatch(swapCompareRuns({ collectionUid }))} disabled={!a && !b} title="Swap A and B" aria-label="Swap A and B" data-testid="load-test-compare-swap">
          <IconArrowsLeftRight size={16} strokeWidth={1.5} />
        </button>
        <RunSlot slot={SLOTS[1]} run={b} currentRun={currentRun} onUpload={(file) => upload('b', file)} onUseCurrent={() => setRun('b', currentRun)} onClear={() => setRun('b', null)} />
      </div>

      {!both && (
        <div className="text-xs text-muted" data-testid="load-test-compare-empty">
          Pick both runs to see the summary, the charts and each request side by side. Changes are shown from A to B: green when B is better. To keep a run for later, export it with Export → JSON on the Run tab.
        </div>
      )}

      {both && (
        <>
          {differences.length > 0 && (
            <div className="machine-banner" role="note" data-testid="load-test-compare-differences">
              These runs were set up differently ({differences.join(', ')}), so some changes may come from the setup rather than the server.
            </div>
          )}

          <section className="flex flex-col gap-2">
            <div className="font-medium">Summary</div>
            <table className="compare-table" data-testid="load-test-compare-summary">
              <thead>
                <tr><th>Metric</th><th>A</th><th>B</th><th>Change</th></tr>
              </thead>
              <tbody>
                {summaryRows(a.report, b.report).map((row) => (
                  <tr key={row.key} data-testid={`load-test-compare-metric-${row.key}`}>
                    <td>{row.label}</td>
                    <td>{row.a}</td>
                    <td>{row.b}</td>
                    <td><Change value={row.change} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <TimeSeriesChart
            title="Over time (from each run's start)"
            testId="load-test-compare-chart"
            timestamps={timelines.seconds}
            relative
            series={chartSeries}
            axes={[{ scale: 'rps', side: 'left', format: (v) => `${v}/s` }, { scale: 'ms', side: 'right', format: (v) => `${v} ms` }]}
            height={280}
          />

          <section className="flex flex-col gap-2">
            <div className="font-medium">Requests</div>
            <div className="overflow-x-auto">
              <table className="compare-table" data-testid="load-test-compare-requests">
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Count A</th>
                    <th>Count B</th>
                    <th>P95 A</th>
                    <th>P95 B</th>
                    <th>P95 change</th>
                    <th>Error % A</th>
                    <th>Error % B</th>
                    <th>Error change</th>
                  </tr>
                </thead>
                <tbody>
                  {requestRows(a.report, b.report).map((row) => (
                    <tr key={row.name} data-testid="load-test-compare-request-row">
                      <td>
                        <span className="method">{row.method}</span> {row.name}
                        {row.only && <span className="compare-only" data-testid="load-test-compare-only">only in {row.only.toUpperCase()}</span>}
                      </td>
                      <td>{formatCount(row.countA)}</td>
                      <td>{formatCount(row.countB)}</td>
                      <td>{formatMs(row.p95A)}</td>
                      <td>{formatMs(row.p95B)}</td>
                      <td><Change value={row.p95Change} /></td>
                      <td>{formatPercent(row.errorA)}</td>
                      <td>{formatPercent(row.errorB)}</td>
                      <td><Change value={row.errorChange} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <div className="font-medium">Run settings</div>
            <table className="compare-table" data-testid="load-test-compare-settings">
              <thead>
                <tr><th>Setting</th><th>A</th><th>B</th></tr>
              </thead>
              <tbody>
                {settings.map((row) => (
                  <tr key={row.label} className={row.differs ? 'differs' : ''} data-testid={`load-test-compare-setting-${row.label}`}>
                    <td>{row.label}{row.differs && <span className="compare-differs">differs</span>}</td>
                    <td>{row.a}</td>
                    <td>{row.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
};

export default CompareRuns;
