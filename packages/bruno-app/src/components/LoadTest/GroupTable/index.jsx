import React from 'react';

/**
 * One row per user group (like k6's "By scenario"): how many users it got and how
 * its requests did together. Shown only when the test has more than one group.
 */
const formatCount = (value) => (value === null || value === undefined ? '–' : Math.round(value).toLocaleString());
const formatMs = (value) => (value === null || value === undefined ? '–' : `${Math.round(value).toLocaleString()} ms`);
const formatPercent = (value) => (value === null || value === undefined ? '–' : `${(value * 100).toFixed(2)}%`);

const GroupTable = ({ rows, usersByGroup }) => {
  if (!rows || rows.length < 2) return null;
  const usersOf = (id) => usersByGroup?.find((group) => group.id === id)?.usersStarted;
  return (
    <div className="group-table-card flex flex-col gap-2" data-testid="load-test-group-table">
      <div className="font-medium">By scenario</div>
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Scenario</th>
              <th>Share</th>
              <th>Users</th>
              <th>Requests</th>
              <th>Req/s</th>
              <th>Avg</th>
              <th>P95</th>
              <th>P99</th>
              <th>Errors</th>
              <th>Failed checks</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} data-testid={`load-test-group-table-row-${row.name}`}>
                <td>{row.name}</td>
                <td>{row.share !== undefined && row.share !== '' ? `${row.share}%` : '–'}</td>
                <td>{formatCount(usersOf(row.id))}</td>
                <td>{formatCount(row.count)}</td>
                <td>{row.rps === null || row.rps === undefined ? '–' : row.rps.toFixed(1)}</td>
                <td>{formatMs(row.latency?.mean)}</td>
                <td>{formatMs(row.latency?.p95)}</td>
                <td>{formatMs(row.latency?.p99)}</td>
                <td className={row.errorRate ? 'text-fail' : ''}>{formatPercent(row.errorRate)}</td>
                <td className={row.failureRate ? 'text-fail' : ''}>{formatPercent(row.failureRate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GroupTable;
