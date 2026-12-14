import React from 'react';

const clock = (seconds = 0) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const describe = ({ status, runName: name, progress, report }) => {
  if (status === 'starting') return `${name} starting`;
  if (status === 'running') return `${name} running ${clock(progress?.elapsedSec)}`;
  if (status === 'stopping') return `${name} stopping`;
  if (status === 'failed') return `${name} failed`;
  const passed = report?.thresholds?.length ? report.thresholds.every((threshold) => threshold.passed) : null;
  if (passed === null) return `${name} finished`;
  return `${name} ${passed ? 'passed' : 'failed'}`;
};

/**
 * In the setup screen's breadcrumb: a link to the current or last run, with its
 * state, so leaving the run screen never hides a run that is still going.
 */
const RunLink = ({ status, runName, progress, report, onOpen }) => {
  const active = status === 'starting' || status === 'running' || status === 'stopping';
  return (
    <button type="button" className={`run-link ${active ? 'run-link-active' : ''}`} onClick={onOpen} data-testid="load-test-open-run">
      {active && <span className="run-link-dot" aria-hidden="true" />}
      {describe({ status, runName, progress, report })}
    </button>
  );
};

export default RunLink;
