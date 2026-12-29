import React, { useMemo, useState } from 'react';
import SelectMenu from '../SelectMenu';
import TimeSeriesChart from '../TimeSeriesChart';

/**
 * The run over time in one chart (like Postman's), drawn k6-style: requests/s and
 * failed/s as filled areas, response time, virtual users, CPU and memory. The legend
 * ticks what is drawn; response-time percentiles and error % are there too, off at
 * first. The request filter scopes everything but users, CPU and memory.
 */

const RESPONSE_SERIES = [
  { key: 'mean', label: 'Avg. response', show: false },
  { key: 'p90', label: 'P90', show: false },
  { key: 'p95', label: 'P95', show: true },
  { key: 'p99', label: 'P99', show: false }
];

const COLORS = {
  rps: '#2f9e8f',
  failed: '#d9534f',
  users: '#9a9a9a',
  cpu: '#5bbfb3',
  memory: '#9b8be0',
  mean: '#7fb3f0',
  p90: '#5b8fd9',
  p95: '#3b6fd6',
  p99: '#7b61d1',
  errors: '#b8432f'
};

const trim = (value) => {
  if (value === 0) return '0';
  if (Math.abs(value) >= 100) return Math.round(value).toLocaleString();
  if (Math.abs(value) < 1) return `${Math.round(value * 100) / 100}`;
  return `${Math.round(value * 10) / 10}`;
};
const ms = (value) => `${trim(value)} ms`;
const perSecond = (value) => `${trim(value)}/s`;
const percent = (value) => `${trim(value)}%`;

const pad2 = (value) => String(value).padStart(2, '0');
const clockTime = (msValue) => {
  const date = new Date(msValue);
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
};

const LoadTestCharts = ({ timeline, requestNames, startedAt }) => {
  const [requestName, setRequestName] = useState('all');
  const [showTable, setShowTable] = useState(false);

  const data = useMemo(() => {
    const pick = (point) => (requestName === 'all' ? point : point.byRequest?.[requestName]);
    const latencyOf = (key) => timeline.map((point) => pick(point)?.latency?.[key] ?? null);
    return {
      seconds: timeline.map((point) => point.second),
      timestamps: timeline.map((point) => (startedAt ? startedAt / 1000 + point.second : point.second)),
      rps: timeline.map((point) => pick(point)?.rps ?? 0),
      failed: timeline.map((point) => {
        const scoped = pick(point);
        return scoped ? (scoped.rps || 0) * (scoped.errorRate || 0) : 0;
      }),
      errors: timeline.map((point) => {
        const scoped = pick(point);
        return scoped && scoped.rps ? (scoped.errorRate || 0) * 100 : 0;
      }),
      mean: latencyOf('mean'),
      p90: latencyOf('p90'),
      p95: latencyOf('p95'),
      p99: latencyOf('p99'),
      users: timeline.map((point) => point.activeVirtualUsers ?? null),
      cpu: timeline.map((point) => point.machine?.cpuPercent ?? null),
      memory: timeline.map((point) => point.machine?.memoryPercent ?? null)
    };
  }, [timeline, requestName, startedAt]);

  const requestOptions = [{ value: 'all', label: 'All requests' }, ...requestNames.map((name) => ({ value: name, label: name }))];
  const reset = () => setRequestName('all');

  const filters = (
    <div className="chart-filters flex items-center justify-end gap-3">
      <button type="button" className="reset-button" onClick={reset} data-testid="load-test-chart-reset">Reset</button>
      <SelectMenu variant="inline" searchable placement="bottom-end" value={requestName} options={requestOptions} onChange={setRequestName} testId="load-test-chart-request" ariaLabel="Request" />
    </div>
  );

  if (timeline.length < 2) {
    return (
      <div className="load-test-chart flex flex-col gap-2" data-testid="load-test-charts">
        <div className="text-xs text-muted p-4 text-center" data-testid="load-test-charts-too-short">
          {timeline.length ? 'The run was shorter than two seconds, so there is no trend to chart. See the numbers above.' : 'Waiting for the first second of results…'}
        </div>
      </div>
    );
  }

  const series = [
    { key: 'rps', label: 'Requests/s', values: data.rps, scale: 'rps', color: COLORS.rps, fill: true, format: perSecond },
    { key: 'failed', label: 'Failed/s', values: data.failed, scale: 'rps', color: COLORS.failed, fill: 0.3, format: perSecond },
    ...RESPONSE_SERIES.map((item) => ({
      key: item.key, label: item.label, values: data[item.key], scale: 'ms', color: COLORS[item.key], width: 2, show: item.show, format: ms
    })),
    { key: 'users', label: 'Virtual users', values: data.users, scale: 'users', color: COLORS.users, dash: [4, 4], format: (value) => `${Math.round(value)}` },
    { key: 'errors', label: 'Error %', values: data.errors, scale: 'percent', range: [0, 100], color: COLORS.errors, show: false, format: percent },
    { key: 'cpu', label: 'CPU %', values: data.cpu, scale: 'percent', color: COLORS.cpu, dash: [2, 3], format: percent },
    { key: 'memory', label: 'Memory %', values: data.memory, scale: 'percent', color: COLORS.memory, dash: [2, 3], format: percent }
  ];
  const relative = !startedAt;
  const timeLabel = (index) => (startedAt ? clockTime(startedAt + data.seconds[index] * 1000) : `${data.seconds[index]}s`);

  return (
    <div className="load-test-chart flex flex-col gap-4" data-testid="load-test-charts">
      {filters}
      <TimeSeriesChart
        title="Performance overview"
        testId="load-test-chart-overview"
        timestamps={data.timestamps}
        relative={relative}
        series={series}
        axes={[{ scale: 'rps', side: 'left', format: perSecond }, { scale: 'ms', side: 'right', format: ms }]}
        height={300}
      />

      <div className="flex justify-end">
        <button type="button" className="link-button" onClick={() => setShowTable((value) => !value)} data-testid="load-test-chart-table-toggle">
          {showTable ? 'Hide table' : 'View as table'}
        </button>
      </div>
      {showTable && (
        <div className="max-h-64 overflow-auto">
          <table data-testid="load-test-chart-table">
            <thead>
              <tr>
                <th>Time</th>
                {series.map((item) => <th key={item.key}>{item.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.seconds.map((second, index) => (
                <tr key={second}>
                  <td>{timeLabel(index)}</td>
                  {series.map((item) => {
                    const value = item.values[index];
                    return <td key={item.key}>{value === null || value === undefined ? '–' : item.format(value)}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default LoadTestCharts;
